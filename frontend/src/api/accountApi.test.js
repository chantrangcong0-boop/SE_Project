import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createAccountApi, parseAccount, validateAccountDraft, validateNewPassword } from './accountApi.js'

const account = { id: 7, username: 'ketoan_new', role: 'ACCOUNTANT', active: true }

test('Account API gửi đúng payload và không lưu mật khẩu trong kết quả', async () => {
  const password = randomUUID()
  const calls = []
  const api = createAccountApi(async (path, options) => {
    calls.push({ path, options })
    return account
  })
  assert.deepEqual(await api.create({ username: ' ketoan_new ', role: 'ACCOUNTANT', password }), account)
  assert.equal(calls[0].path, '/api/v1/users')
  assert.equal(calls[0].options.method, 'POST')
  assert.deepEqual(JSON.parse(calls[0].options.body), { username: 'ketoan_new', role: 'ACCOUNTANT', password })
  assert.equal(Object.hasOwn(account, 'password'), false)
})

test('Danh sách dùng signal và từ chối phản hồi chứa thông tin mật hoặc ID trùng', async () => {
  const controller = new AbortController()
  const api = createAccountApi(async (path, options) => {
    assert.equal(path, '/api/v1/users')
    assert.equal(options.signal, controller.signal)
    return [account]
  })
  assert.deepEqual(await api.list(controller.signal), [account])
  for (const result of [{}, [account, account], [{ ...account, passwordHash: 'not-a-real-hash' }]]) {
    await assert.rejects(createAccountApi(async () => result).list(), { code: 'INVALID_RESPONSE' })
  }
})

test('Khóa/mở khóa và đặt lại mật khẩu dùng đúng route; write không bị hủy giữa chừng bởi signal', async () => {
  const calls = []
  const api = createAccountApi(async (path, options) => {
    calls.push({ path, options })
    return { ...account, active: false }
  })
  await api.changeActive(7, false)
  await api.resetPassword(7, randomUUID())
  assert.equal(calls[0].path, '/api/v1/users/7')
  assert.equal(calls[0].options.method, 'PATCH')
  assert.deepEqual(JSON.parse(calls[0].options.body), { active: false })
  assert.equal(calls[1].path, '/api/v1/users/7/password')
  assert.equal(calls[1].options.method, 'POST')
  assert.equal(calls.every(call => !Object.hasOwn(call.options, 'signal')), true)
})

test('Không chấp nhận trả nhầm tài khoản hoặc trạng thái sau ghi', async () => {
  await assert.rejects(createAccountApi(async () => ({ ...account, id: 8 })).changeActive(7, true), { code: 'INVALID_RESPONSE' })
  await assert.rejects(createAccountApi(async () => account).changeActive(7, false), { code: 'INVALID_RESPONSE' })
  await assert.rejects(createAccountApi(async () => ({ ...account, role: 'BQL' })).create({
    username: account.username, role: account.role, password: randomUUID(),
  }), { code: 'INVALID_RESPONSE' })
})

test('401/403/409 và lỗi mạng được giữ nguyên để giao diện xử lý đúng', async () => {
  for (const status of [401, 403, 409]) {
    const failure = Object.assign(new Error('test failure'), { status })
    await assert.rejects(createAccountApi(async () => { throw failure }).list(), error => error === failure)
  }
  await assert.rejects(createAccountApi(async () => { throw new Error('offline') }).list(), /offline/)
})

test('Kiểm mật khẩu theo byte UTF-8, không trim mật khẩu và không chấp nhận trường/ID sai', async () => {
  const password = ' ' + randomUUID() + ' '
  assert.equal(validateNewPassword(password), password)
  for (const input of [null, '', 'short', 'a'.repeat(73), 'ấ'.repeat(25)]) {
    assert.throws(() => validateNewPassword(input), { code: 'VALIDATION_ERROR', field: 'password' })
  }
  for (const input of [{ username: 'bad name', role: 'BQL' }, { username: 'ok', role: 'ADMIN' }]) {
    assert.throws(() => validateAccountDraft({ ...input, password }), { code: 'VALIDATION_ERROR' })
  }
  await assert.rejects(createAccountApi().changeActive(0, false), { code: 'VALIDATION_ERROR' })
  await assert.rejects(createAccountApi().changeActive(7, 'false'), { code: 'VALIDATION_ERROR' })
  for (const row of [{ ...account, active: 'true' }, { ...account, role: 'ADMIN' }, { ...account, id: 0 }, null]) {
    assert.throws(() => parseAccount(row), { code: 'INVALID_RESPONSE' })
  }
})

test('HT3.14: tự đổi mật khẩu gửi đúng payload và kiểm mật khẩu mới trước khi gửi', async () => {
  const calls = []
  const api = createAccountApi(async (path, options) => {
    calls.push([path, options.method, JSON.parse(options.body)])
    return undefined
  })
  const next = randomUUID()
  await api.changeOwnPassword('current-secret', next)
  assert.deepEqual(calls, [['/api/v1/auth/password', 'POST', { currentPassword: 'current-secret', newPassword: next }]])
  await assert.rejects(api.changeOwnPassword('', next), { field: 'currentPassword' })
  await assert.rejects(api.changeOwnPassword('current-secret', 'short'), { field: 'password' })
  assert.equal(calls.length, 1)
})
