import test from 'node:test'
import assert from 'node:assert/strict'
import { ApiError, createAuthClient } from './auth.js'

const user = { id: 1, username: 'bql_test', role: 'BQL' }
const session = { accessToken: 't'.repeat(43), tokenType: 'Bearer', expiresIn: 1800, user }
const response = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json' },
})

test('login uses the contract and sends Bearer on later API calls', async () => {
  const calls = []
  const client = createAuthClient(async (path, options) => {
    calls.push({ path, options })
    return response(calls.length === 1 ? session : [])
  })
  assert.deepEqual(await client.login('bql_test', 'test-password'), user)
  await client.request('/api/v1/apartments')
  assert.equal(calls[0].path, '/api/v1/auth/login')
  assert.deepEqual(JSON.parse(calls[0].options.body), { username: 'bql_test', password: 'test-password' })
  assert.equal(calls[1].options.headers.get('Authorization'), 'Bearer ' + session.accessToken)
  assert.equal(calls[1].options.credentials, 'omit')
  assert.equal(calls[1].options.cache, 'no-store')
})

test('invalid successful login creates no session and logout sends the old token', async () => {
  const calls = []
  const client = createAuthClient(async (path, options) => {
    calls.push({ path, options })
    if (calls.length === 1) return response({ ...session, expiresIn: -1 })
    if (path.endsWith('/login')) return response(session)
    return new Response(null, { status: 204 })
  })
  await assert.rejects(client.login('bql_test', 'test-password'), { code: 'INVALID_RESPONSE' })
  assert.equal(client.currentUser(), null)
  await client.login('bql_test', 'test-password')
  await client.logout()
  assert.equal(calls[2].path, '/api/v1/auth/logout')
  assert.equal(calls[2].options.headers.get('Authorization'), 'Bearer ' + session.accessToken)
  assert.equal(client.currentUser(), null)
})

test('expired sessions are discarded and no longer sent', async () => {
  let time = 0
  let lastHeaders
  const client = createAuthClient(async (_path, options) => {
    lastHeaders = options.headers
    return response(session)
  }, () => time)
  await client.login('bql_test', 'test-password')
  time = 1_800_000
  assert.equal(client.currentUser(), null)
  await client.request('/api/v1/apartments')
  assert.equal(lastHeaders.get('Authorization'), null)
})

test('401 clears the session and preserves the backend error', async () => {
  let call = 0
  const client = createAuthClient(async () => ++call === 1 ? response(session)
    : response({ code: 'UNAUTHENTICATED', message: 'Vui lòng đăng nhập.' }, 401))
  await client.login('bql_test', 'test-password')
  await assert.rejects(client.request('/api/v1/apartments'), error =>
    error instanceof ApiError && error.status === 401 && error.code === 'UNAUTHENTICATED')
  assert.equal(client.currentUser(), null)
})

test('403 preserves login and returns the permission message', async () => {
  let call = 0
  const client = createAuthClient(async () => ++call === 1 ? response(session)
    : response({ code: 'FORBIDDEN', message: 'Bạn không có quyền thực hiện thao tác này.' }, 403))
  await client.login('bql_test', 'test-password')
  await assert.rejects(client.request('/api/v1/apartments/101', { method: 'PATCH' }), error =>
    error.status === 403 && error.message === 'Bạn không có quyền thực hiện thao tác này.')
  assert.deepEqual(client.currentUser(), user)
})

test('CSV uses the current Bearer session, retains the BOM and handles 401', async () => {
  const csv = '\uFEFFKỳ,Căn hộ\r\n'
  const path = '/api/v1/reports/periods/1/export.csv'
  const controller = new AbortController()
  let expired = false
  const client = createAuthClient(async (url, options) => {
    if (url.endsWith('/login')) return response(session)
    assert.equal(url, path)
    assert.equal(options.headers.get('Authorization'), 'Bearer ' + session.accessToken)
    assert.equal(options.headers.get('Accept'), 'text/csv, application/json')
    assert.equal(options.signal, controller.signal)
    if (expired) return response({ code: 'UNAUTHENTICATED' }, 401)
    return new Response(csv, { headers: { 'Content-Type': 'text/csv;charset=UTF-8' } })
  })
  await client.login('bql_test', 'test-password')
  const request = { responseType: 'csv', signal: controller.signal }
  const blob = await client.request(path, request)
  assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), new TextEncoder().encode(csv))
  expired = true
  await assert.rejects(client.request(path, request), { status: 401, code: 'UNAUTHENTICATED' })
  assert.equal(client.currentUser(), null)
})

test('CSV rejects a successful response with the wrong content type', async () => {
  const client = createAuthClient(async () => response({}))
  await assert.rejects(client.request('/api/v1/reports/periods/1/export.csv', { responseType: 'csv' }),
    { code: 'INVALID_RESPONSE' })
})

test('field validation errors remain available for form inputs', async () => {
  const client = createAuthClient(async () => response({
    code: 'VALIDATION_ERROR', message: 'Vui lòng nhập tài khoản.', field: 'username',
  }, 400))
  await assert.rejects(client.login('', ''), error => error.field === 'username' && error.status === 400)
})

test('refuses external URLs so session tokens are not sent elsewhere', async () => {
  const client = createAuthClient(() => { throw new Error('fetch must not run') })
  await assert.rejects(client.request('https://other.invalid/api/data'), TypeError)
  await assert.rejects(client.request('//other.invalid/api/data'), TypeError)
})

test('forgetting a pending login prevents its response restoring the session', async () => {
  let finish
  const client = createAuthClient(() => new Promise(resolve => { finish = resolve }))
  const login = client.login('bql_test', 'test-password')
  client.clearSession()
  finish(response(session))
  await login
  assert.equal(client.currentUser(), null)
})

test('a stale 401 does not clear a newer login', async () => {
  let finish
  const client = createAuthClient(async path => path.endsWith('/login') ? response(session)
    : new Promise(resolve => { finish = resolve }))
  await client.login('bql_test', 'test-password')
  const pending = client.request('/api/v1/apartments')
  await client.login('bql_test', 'test-password')
  finish(response({ code: 'UNAUTHENTICATED' }, 401))
  await assert.rejects(pending, ApiError)
  assert.deepEqual(client.currentUser(), user)
})
