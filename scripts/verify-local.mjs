import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { createAuthClient } from '../frontend/src/api/auth.js'
import { createAuthSession } from '../frontend/src/auth/authSession.js'
import { createApartmentApiAdapter } from '../frontend/src/api/apartmentApiAdapter.js'

const args = process.argv.slice(2)
const reportIndex = args.indexOf('--report')
const baseIndex = args.indexOf('--base-url')
const ht3DemoData = args.includes('--ht3-demo-data')
const base = baseIndex < 0 ? 'http://127.0.0.1:5173' : args[baseIndex + 1]
const origin = new URL(base)
if (!['127.0.0.1', 'localhost'].includes(origin.hostname) || origin.protocol !== 'http:') throw new Error('Only local HTTP targets are allowed.')
const bqlPassword = process.env.AN_CU_BQL_PASSWORD
const accountantPassword = process.env.AN_CU_ACCOUNTANT_PASSWORD
if (!bqlPassword || !accountantPassword) throw new Error('Set both demo password environment variables.')
const results = []
async function check(name, fn) {
  try { await fn(); results.push({ name, status: 'PASS' }); console.log('PASS: ' + name) }
  catch (error) {
    // Never serialize request bodies, headers, assertions containing tokens, or server errors.
    results.push({ name, status: 'FAIL', errorType: error.name, httpStatus: error.status ?? null })
    console.log('FAIL: ' + name + ' (' + error.name + ')')
  }
}
const localFetch = (path, options) => fetch(new URL(path, origin), { ...options, signal: options?.signal ?? AbortSignal.timeout(10000) })
await check('Frontend HTTP', async () => assert.equal((await fetch(origin, { signal: AbortSignal.timeout(10000) })).status, 200))
await check('Frontend API mode', async () => {
  const module = await (await fetch(new URL('/src/data/apartmentDataSource.js', origin))).text()
  assert.match(module, /"VITE_APARTMENT_DATA_SOURCE":\s*"api"/)
})
for (const [username, password, role] of [['demo_bql', bqlPassword, 'BQL'], ['demo_ketoan', accountantPassword, 'ACCOUNTANT']]) {
  const client = createAuthClient(localFetch)
  const session = createAuthSession(client)
  const apartments = createApartmentApiAdapter(session.request)
  await check(role + ': login + T6/T8 session', async () => {
    await session.login(username, password)
    assert.equal(session.getSnapshot().user.role, role)
  })
  if (session.getSnapshot().status !== 'authenticated') {
    results.push({ name: role + ': dependent API checks', status: 'BLOCKED' })
    continue
  }
  await check(role + ': apartment list', async () => assert.ok((await apartments.listApartments()).some((a) => a.code === 'A101')))
  await check(role + ': exact search, trim/case', async () => assert.deepEqual((await apartments.searchApartments('  a101  ')).map((a) => a.id), [101]))
  await check(role + ': A10/Z999 empty', async () => {
    assert.deepEqual(await apartments.searchApartments('A10'), [])
    assert.deepEqual(await apartments.searchApartments('Z999'), [])
  })
  await check(role + ': A101 detail and residents', async () => {
    assert.deepEqual(await apartments.getApartmentById(101), { id: 101, code: 'A101', areaM2: 70, version: 0 })
    const residents = await apartments.getResidentsByApartmentId(101)
    assert.ok(residents.every(({ apartmentId }) => apartmentId === 101))
    assert.deepEqual(residents.filter(({ id }) => id === 1001 || id === 1002)
      .map(({ id, apartmentId, fullName }) => ({ id, apartmentId, fullName }))
      .sort((a, b) => a.id - b.id), [
      { id: 1001, apartmentId: 101, fullName: 'Cư dân mẫu A101-01' },
      { id: 1002, apartmentId: 101, fullName: 'Cư dân mẫu A101-02' },
    ])
  })
  await check(role + ': A102 exists, residents match the selected fixture', async () => {
    assert.equal((await apartments.getApartmentById(102)).code, 'A102')
    const residents = await apartments.getResidentsByApartmentId(102)
    assert.ok(residents.every(({ apartmentId }) => apartmentId === 102))
    // A saved demo DB may already have residents from a previous HT3 run.
    if (ht3DemoData) assert.ok(residents.length > 0)
  })
  await check(role + ': B201 no cross-apartment residents', async () => {
    const residents = await apartments.getResidentsByApartmentId(103)
    assert.ok(residents.some(({ id }) => id === 1003))
    assert.ok(residents.every(({ apartmentId }) => apartmentId === 103))
  })
  await check(role + ': missing apartment 999', async () => assert.equal(await apartments.getApartmentById(999), null))
  await check(role + ': validation 400', async () => {
    await assert.rejects(client.request('/api/v1/apartments?code='), { status: 400, code: 'VALIDATION_ERROR' })
  })
  if (role === 'ACCOUNTANT') {
    await check('ACCOUNTANT: denied PATCH 403, data unchanged', async () => {
      await assert.rejects(client.request('/api/v1/apartments/101', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}',
      }), { status: 403 })
      assert.equal(session.getSnapshot().status, 'authenticated')
      assert.equal((await apartments.getApartmentById(101)).areaM2, 70)
    })
  }
  await check(role + ': frontend logout forgets session', async () => {
    await session.logout()
    assert.equal(client.currentUser(), null)
    await assert.rejects(session.request('/api/v1/apartments'), { status: 401 })
  })
}
await check('Wrong application password -> 401', async () => {
  const client = createAuthClient(localFetch)
  await assert.rejects(client.login('demo_bql', 'invalid-' + crypto.randomUUID()), { status: 401, code: 'INVALID_CREDENTIALS' })
})
await check('Missing auth -> backend 401 through proxy', async () => {
  const client = createAuthClient(localFetch)
  await assert.rejects(client.request('/api/v1/apartments'), { status: 401, code: 'UNAUTHENTICATED' })
})
const report = { timestamp: new Date().toISOString(), baseUrl: origin.origin, transport: 'real HTTP via Vite -> Spring Boot -> configured database', results }
if (reportIndex >= 0) await writeFile(args[reportIndex + 1], JSON.stringify(report, null, 2), { flag: 'wx' })
console.log(JSON.stringify({ pass: results.filter((r) => r.status === 'PASS').length, fail: results.filter((r) => r.status === 'FAIL').length, blocked: results.filter((r) => r.status === 'BLOCKED').length }))
if (results.some((r) => r.status !== 'PASS')) process.exitCode = 1
