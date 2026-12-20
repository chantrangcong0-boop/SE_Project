import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// A-07, A-09, E-28 (HT3.06, HT3.14). Run from the repo root after an API-mode build. All requests are intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://accounts.invalid'
const users = '/api/v1/users'
const account = { id: 2, username: 'demo2', role: 'ACCOUNTANT', active: true }
const accounts = []
const current = randomBytes(18).toString('hex')
const overLimit = randomBytes(36).toString('hex') + 'x'
const atLimit = 'ấ'.repeat(24) // 72 bytes in UTF-8
const writes = []
const toggles = []
let logoutRequests = 0

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(5000)
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin !== origin) return route.abort()
    const path = url.pathname
    if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
    if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
    if (path === '/api/v1/auth/login') return route.fulfill({ json: {
      accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800,
      user: { id: 1, username: 'demo', role: 'BQL' },
    } })
    if (path === users && request.method() === 'GET') return route.fulfill({ json: accounts })
    if (path === users + '/2' && request.method() === 'PATCH') {
      const { active } = request.postDataJSON()
      toggles.push(active)
      account.active = active
      return route.fulfill({ json: account })
    }
    if (request.method() !== 'POST') return route.abort()
    if (path === '/api/v1/auth/logout') {
      logoutRequests++
      return route.fulfill({ status: 401 })
    }
    const { password, currentPassword, newPassword } = request.postDataJSON()
    writes.push({ path, intact: (password ?? newPassword) === atLimit })
    if (path === '/api/v1/auth/password') {
      if (currentPassword !== current) return route.fulfill({ status: 400, json: {
        code: 'VALIDATION_ERROR', field: 'currentPassword', message: 'Mật khẩu hiện tại không đúng.',
      } })
      return route.fulfill({ status: 204 })
    }
    if (path === users) {
      accounts.push(account)
      return route.fulfill({ status: 201, json: account })
    }
    if (path === users + '/2/password') return route.fulfill({ json: account })
    return route.abort()
  })

  async function checkPassword(form, action, path, ...fields) {
    const submit = form.getByRole('button', { name: action, exact: true })
    const before = writes.length
    for (const field of fields) {
      await field.focus()
      await page.keyboard.insertText(overLimit)
      assert.equal((await field.inputValue()).length, overLimit.length, action)
    }
    await submit.click()
    await form.locator('.field-error').filter({ hasText: '72 byte UTF-8' }).waitFor()
    assert.equal(await fields[0].getAttribute('aria-invalid'), 'true')
    assert.equal(writes.length, before)

    for (const field of fields) await field.fill(atLimit)
    const response = page.waitForResponse(origin + path)
    await submit.click()
    await response
    assert.deepEqual(writes.slice(before), [{ path, intact: true }])
  }

  async function login(password) {
    await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
    await page.getByLabel('Mật khẩu', { exact: true }).fill(password)
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  }
  await page.goto(origin + '/?view=accounts')
  await login(current)

  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()
  const create = page.getByRole('form', { name: 'Tạo tài khoản' })
  await create.getByLabel('Tên đăng nhập').fill(account.username)
  await checkPassword(create, 'Lưu tài khoản', users, create.getByLabel('Mật khẩu tạm thời'))
  await create.waitFor({ state: 'hidden' })

  await page.getByRole('button', { name: 'Đặt lại mật khẩu' }).click()
  const reset = page.getByRole('form', { name: /Đặt lại mật khẩu/ })
  await checkPassword(reset, 'Đặt lại mật khẩu', users + '/2/password', reset.getByLabel('Mật khẩu tạm thời'))
  await reset.waitFor({ state: 'hidden' })

  const lock = page.getByRole('button', { name: 'Khóa', exact: true })
  const dialog = page.getByRole('dialog', { name: /tài khoản demo2/ })
  await lock.click()
  await dialog.getByRole('button', { name: 'Hủy' }).and(page.locator(':focus')).waitFor()
  await page.keyboard.press('Escape')
  await lock.and(page.locator(':focus')).waitFor()
  assert.deepEqual(toggles, [])
  await lock.click()
  await dialog.getByRole('button', { name: 'Xác nhận' }).click()
  await page.getByRole('button', { name: 'Mở khóa', exact: true }).click()
  await dialog.getByRole('button', { name: 'Xác nhận' }).click()
  await lock.waitFor()
  assert.deepEqual(toggles, [false, true])
  console.log('PASS D-13 | Esc hủy và trả tiêu điểm, xác nhận khóa và mở khóa.')

  await page.getByLabel('Tài khoản demo').click()
  await page.getByRole('button', { name: 'Đổi mật khẩu' }).click()
  const change = page.getByRole('region', { name: 'Đổi mật khẩu' })
  const currentField = change.getByLabel('Mật khẩu hiện tại')
  await currentField.fill(randomBytes(18).toString('hex'))
  await checkPassword(change, 'Đổi mật khẩu', '/api/v1/auth/password',
    change.getByLabel(/^Mật khẩu mới/), change.getByLabel('Nhập lại mật khẩu mới'))
  await change.locator('.field-error').filter({ hasText: 'Mật khẩu hiện tại không đúng' }).waitFor()
  assert.equal(await currentField.getAttribute('aria-invalid'), 'true')

  await currentField.fill(current)
  const changed = page.waitForResponse(origin + '/api/v1/auth/password')
  await change.getByRole('button', { name: 'Đổi mật khẩu' }).click()
  assert.equal((await changed).status(), 204)
  await page.getByRole('heading', { name: 'Đăng nhập vào An Cư' }).waitFor()
  await page.getByRole('status').filter({ hasText: /Đã đổi mật khẩu.*đăng nhập lại/i }).waitFor()
  assert.equal(await change.count(), 0)
  assert.equal(await page.getByLabel('Tài khoản demo').count(), 0)
  assert.equal(logoutRequests, 0)
  console.log('PASS A-07, A-09 | Không cắt mật khẩu, chỉ về màn đăng nhập khi tự đổi thành công.')

  // CX-15-01: navigation sees the revoked session before the password response arrives.
  await login(atLimit)
  await page.getByLabel('Tài khoản demo').click()
  await page.getByRole('button', { name: 'Đổi mật khẩu' }).click()
  await currentField.fill(atLimit)
  await change.getByLabel(/^Mật khẩu mới/).fill(current)
  await change.getByLabel('Nhập lại mật khẩu mới').fill(current)
  const passwordResponse = Promise.withResolvers()
  await page.route(origin + '/api/v1/auth/password', async route => {
    await passwordResponse.promise
    await route.fulfill({ status: 204 })
  })
  await page.route(origin + '/api/v1/donations/campaigns', route =>
    route.fulfill({ status: 401, json: { code: 'UNAUTHENTICATED' } }))
  const submitted = page.waitForRequest(origin + '/api/v1/auth/password')
  await change.getByRole('button', { name: 'Đổi mật khẩu' }).click()
  await submitted
  await page.getByRole('button', { name: 'Quỹ đóng góp' }).click()
  await page.getByRole('status').filter({ hasText: /hết hạn/ }).waitFor()
  passwordResponse.resolve()
  await page.getByRole('status').filter({ hasText: /Đã đổi mật khẩu.*đăng nhập lại/i }).waitFor()
  assert.equal(logoutRequests, 0)
  console.log('PASS E-28 | Không mất xác nhận đổi mật khẩu khi trang khác trả 401 trước phản hồi 204.')
} finally {
  await browser.close()
}
