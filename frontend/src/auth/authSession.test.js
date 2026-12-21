import test from 'node:test'
import assert from 'node:assert/strict'
import { createAuthClient, ApiError } from '../api/auth.js'
import { createAuthSession, canReadApartments } from './authSession.js'

const user = { id: 1, username: 'test-user', role: 'BQL' }
const response = (body, status = 200) => new Response(JSON.stringify(body), { status })
const loginResponse = () => response({ accessToken: 't'.repeat(43), tokenType: 'Bearer', expiresIn: 2, user })

test('UI lifecycle publishes login and logout without storing credentials or tokens', async () => {
  const session = createAuthSession(createAuthClient(async () => loginResponse()))
  const events = []
  const unsubscribe = session.subscribe(() => events.push(session.getSnapshot().status))
  assert.equal(session.getSnapshot().status, 'anonymous')
  await session.login('test-user', 'test-only-password')
  assert.deepEqual(session.getSnapshot().user, user)
  assert.ok(!('token' in session.getSnapshot()))
  session.logout()
  assert.deepEqual(events, ['authenticating', 'authenticated', 'anonymous'])
  unsubscribe()
})

test('changing own password clears the revoked session locally without a logout request', async () => {
  const calls = []
  const client = createAuthClient(async path => {
    calls.push(path)
    return loginResponse()
  })
  const session = createAuthSession(client)
  await session.login(user.username, 'test-only-password')
  const active = session.getSnapshot()
  session.passwordChanged(active)
  assert.equal(client.currentUser(), null)
  assert.equal(session.getSnapshot().status, 'anonymous')
  assert.equal(session.getSnapshot().user, null)
  assert.match(session.getSnapshot().notice, /Đã đổi mật khẩu.*đăng nhập lại/i)
  await assert.rejects(session.request('/api/v1/apartments'), { status: 401 })
  assert.deepEqual(calls, ['/api/v1/auth/login'])
})

test('E-28 / CX-15-01: password success replaces the expiry notice from a concurrent 401', async () => {
  const session = createAuthSession(createAuthClient(async path =>
    path.endsWith('/login') ? loginResponse() : response({}, 401)))
  await session.login(user.username, 'test-only-password')
  const atSubmit = session.getSnapshot()
  await assert.rejects(session.request('/api/v1/donations/campaigns'), { status: 401 })
  assert.match(session.getSnapshot().notice, /hết hạn/)
  session.passwordChanged(atSubmit)
  assert.equal(session.getSnapshot().status, 'anonymous')
  assert.match(session.getSnapshot().notice, /Đã đổi mật khẩu.*đăng nhập lại/i)
})

test('E-28: password success from an older session cannot overwrite a later expiry or explicit logout', async () => {
  const session = createAuthSession(createAuthClient(async path =>
    path.endsWith('/login') ? loginResponse() : response({}, 401)))
  await session.login(user.username, 'test-only-password')
  const previous = session.getSnapshot()
  await assert.rejects(session.request('/api/v1/apartments'), { status: 401 })
  await session.login(user.username, 'test-only-password')
  await assert.rejects(session.request('/api/v1/apartments'), { status: 401 })
  const expired = session.getSnapshot()
  session.passwordChanged(previous)
  assert.equal(session.getSnapshot(), expired)

  await session.login(user.username, 'test-only-password')
  const active = session.getSnapshot()
  await session.logout()
  const signedOut = session.getSnapshot()
  session.passwordChanged(active)
  assert.equal(session.getSnapshot(), signedOut)
})

test('a late password change response cannot sign out a newer session of the same user', async () => {
  const client = createAuthClient(async () => loginResponse())
  const session = createAuthSession(client)
  await session.login(user.username, 'test-only-password')
  const previous = session.getSnapshot()
  await session.login(user.username, 'test-only-password')
  session.passwordChanged(previous)
  assert.equal(session.getSnapshot().status, 'authenticated')
  assert.deepEqual(client.currentUser(), user)
})

for (const expiresFirst of [false, true]) {
  test(`self password reset keeps its confirmation when concurrent expiry is ${expiresFirst}`, async () => {
    const client = createAuthClient(async path => path.endsWith('/login') ? loginResponse() : response({}, 401))
    const session = createAuthSession(client)
    await session.login(user.username, 'test-only-password')
    const atSubmit = session.getSnapshot()
    if (expiresFirst) await assert.rejects(session.request('/api/v1/users'), { status: 401 })
    const notice = 'Đã đặt lại mật khẩu và thu hồi các phiên cũ. Vui lòng đăng nhập lại bằng mật khẩu mới.'
    session.passwordChanged(atSubmit, notice)
    assert.equal(client.currentUser(), null)
    assert.equal(session.getSnapshot().status, 'anonymous')
    assert.equal(session.getSnapshot().notice, notice)
  })
}

test('a late self-reset confirmation cannot replace a newer login or explicit logout', async () => {
  const session = createAuthSession(createAuthClient(async () => loginResponse()))
  await session.login(user.username, 'test-only-password')
  const previous = session.getSnapshot()
  await session.login(user.username, 'test-only-password')
  const newer = session.getSnapshot()
  const notice = 'Đã đặt lại mật khẩu. Vui lòng đăng nhập lại.'
  session.passwordChanged(previous, notice)
  assert.equal(session.getSnapshot(), newer)
  await session.logout()
  const signedOut = session.getSnapshot()
  session.passwordChanged(newer, notice)
  assert.equal(session.getSnapshot(), signedOut)
})

test('TTL expiry returns UI to login and blocks further transport calls', async () => {
  let now = 0
  let calls = 0
  const session = createAuthSession(createAuthClient(async () => { calls++; return loginResponse() }, () => now))
  await session.login('test-user', 'test-only-password')
  now = 2000
  session.checkSession()
  assert.equal(session.getSnapshot().status, 'anonymous')
  assert.match(session.getSnapshot().notice, /hết hạn/)
  await assert.rejects(session.request('/api/v1/apartments'), { status: 401 })
  assert.equal(calls, 1)
})

test('401 signs out, 403 keeps user authenticated', async () => {
  for (const status of [401, 403]) {
    const session = createAuthSession(createAuthClient(async (path) => path.endsWith('/login') ? loginResponse() : response({}, status)))
    await session.login('test-user', 'test-only-password')
    await assert.rejects(session.request('/api/v1/apartments'), { status })
    assert.equal(session.getSnapshot().status, status === 401 ? 'anonymous' : 'authenticated')
  }
})

test('login 400/401/403/network errors return to anonymous and remain available to form', async () => {
  for (const error of [new ApiError(400), new ApiError(401), new ApiError(403), new TypeError('offline')]) {
    const session = createAuthSession(createAuthClient(async () => { throw error }))
    await assert.rejects(session.login('test-user', 'test-only-password'), (caught) => caught === error)
    assert.equal(session.getSnapshot().status, 'anonymous')
  }
})

test('logout during pending login prevents the response restoring UI or token', async () => {
  let finish
  const client = createAuthClient(() => new Promise((resolve) => { finish = resolve }))
  const session = createAuthSession(client)
  const pending = session.login('test-user', 'test-only-password')
  session.logout()
  finish(loginResponse())
  await pending
  assert.equal(session.getSnapshot().status, 'anonymous')
  assert.equal(client.currentUser(), null)
})

test('a stale 401 cannot sign out a newer UI session', async () => {
  let finish
  const session = createAuthSession(createAuthClient(async (path) => path.endsWith('/login') ? loginResponse() : new Promise((resolve) => { finish = resolve })))
  await session.login('test-user', 'test-only-password')
  const pending = session.request('/api/v1/apartments')
  await session.login('test-user', 'test-only-password')
  finish(response({}, 401))
  await assert.rejects(pending, { status: 401 })
  assert.equal(session.getSnapshot().status, 'authenticated')
})

test('both approved roles can read; no inferred write permissions', () => {
  assert.equal(canReadApartments({ role: 'BQL' }), true)
  assert.equal(canReadApartments({ role: 'ACCOUNTANT' }), true)
  assert.equal(canReadApartments({ role: 'OTHER' }), false)
  assert.equal(canReadApartments(null), false)
})

test('older login completion cannot overwrite a newer login user', async () => {
  const pending = []
  const session = createAuthSession(createAuthClient(() => new Promise((resolve) => pending.push(resolve))))
  const older = session.login('older', 'test-only-password')
  const newer = session.login('newer', 'test-only-password')
  pending[1](response({ accessToken: 'n'.repeat(43), tokenType: 'Bearer', expiresIn: 1800, user: { ...user, username: 'newer' } }))
  await newer
  pending[0](loginResponse())
  await older
  assert.equal(session.getSnapshot().user.username, 'newer')
})
