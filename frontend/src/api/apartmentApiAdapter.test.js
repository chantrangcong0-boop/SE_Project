import test from 'node:test'
import assert from 'node:assert/strict'
import { createApartmentApiAdapter } from './apartmentApiAdapter.js'
import { ApiError, createAuthClient } from './auth.js'
import { createAuthSession } from '../auth/authSession.js'
import { errorPresentation } from './errorPresentation.js'

const apartment = { id: 101, code: 'A101', areaM2: 70, version: 0 }
const resident = {
  id: 1001,
  apartmentId: 101,
  fullName: 'Cư dân mẫu A101-01',
  phone: null,
  isHead: false,
  status: 'ACTIVE',
  movedOutOn: null,
  gender: null,
  dateOfBirth: null,
  idNumber: null,
  relationship: null,
  movedInOn: null,
  version: 0,
}
const json = (body, status = 200) => new Response(JSON.stringify(body), { status })

test('apartment writes use the authenticated transport and the correct method and body', async () => {
  const calls = []
  const adapter = createApartmentApiAdapter(async (path, options) => {
    calls.push([path, options.method, options.body && JSON.parse(options.body), options.headers])
    return { ...apartment, areaM2: 71.25, version: 1 }
  })
  assert.equal((await adapter.createApartment({ code: 'A101', areaM2: 71.25 })).id, 101)
  assert.equal((await adapter.updateApartment(101, { areaM2: 71.25, version: 0 })).version, 1)
  await adapter.deleteApartment(101)
  const headers = { 'Content-Type': 'application/json' }
  assert.deepEqual(calls, [
    ['/api/v1/apartments', 'POST', { code: 'A101', areaM2: 71.25 }, headers],
    ['/api/v1/apartments/101', 'PATCH', { areaM2: 71.25, version: 0 }, headers],
    ['/api/v1/apartments/101', 'DELETE', undefined, undefined],
  ])
})

test('T7 mapping: list, encoded exact search, detail and residents; forwards cancellation', async () => {
  const calls = []
  const signal = new AbortController().signal
  const adapter = createApartmentApiAdapter(async (path, options) => {
    calls.push([path, options.signal])
    if (path.endsWith('/residents')) return [resident]
    return path.endsWith('/101') ? { ...apartment, ignored: true } : [apartment]
  })
  assert.deepEqual(await adapter.listApartments({ signal }), [apartment])
  assert.deepEqual(await adapter.searchApartments(' a101 ', { signal }), [apartment])
  assert.deepEqual(await adapter.getApartmentById(101, { signal }), apartment)
  assert.deepEqual(await adapter.getResidentsByApartmentId(101, { signal }), [resident])
  assert.deepEqual(calls.map(([path]) => path), ['/api/v1/apartments', '/api/v1/apartments?code=A101', '/api/v1/apartments/101', '/api/v1/apartments/101/residents'])
  assert.ok(calls.every(([, sentSignal]) => sentSignal === signal))
  await adapter.searchApartments('A&?')
  assert.equal(calls.at(-1)[0], '/api/v1/apartments?code=A%26%3F')
})

test('empty query requests all apartments; no search prefix or substring behavior in adapter', async () => {
  let url
  const adapter = createApartmentApiAdapter(async (path) => { url = path; return [] })
  assert.deepEqual(await adapter.searchApartments('   '), [])
  assert.equal(url, '/api/v1/apartments')
  await adapter.searchApartments('A10')
  assert.equal(url, '/api/v1/apartments?code=A10')
})

test('exact search never accepts a database collation false positive', async () => {
  const adapter = createApartmentApiAdapter(async () => [apartment])
  assert.deepEqual(await adapter.searchApartments('A10¹'), [])
})

test('only apartment-specific 404 maps to null; A102 residents remain an empty array', async () => {
  const adapter = createApartmentApiAdapter(async (path) => {
    if (path.includes('/999')) throw new ApiError(404, { code: 'APARTMENT_NOT_FOUND' })
    if (path.endsWith('/residents')) return []
    return { id: 102, code: 'A102', areaM2: 62.5, version: 0 }
  })
  assert.equal(await adapter.getApartmentById(999), null)
  assert.equal((await adapter.getApartmentById(102)).code, 'A102')
  assert.deepEqual(await adapter.getResidentsByApartmentId(102), [])
  await assert.rejects(adapter.getResidentsByApartmentId(999), { status: 404 })
  const missingRoute = createApartmentApiAdapter(async () => { throw new ApiError(404, { code: 'NOT_FOUND' }) })
  await assert.rejects(missingRoute.getApartmentById(101), { status: 404, code: 'NOT_FOUND' })
})

test('rejects malformed responses, wrong apartment and cross-apartment residents', async () => {
  for (const body of [null, {}, { data: [apartment] }, [{ ...apartment, areaM2: '70' }], [{ ...apartment, version: undefined }], [{ ...apartment, version: -1 }],
    [{ ...apartment, version: 1.5 }]]) {
    const adapter = createApartmentApiAdapter(async () => body)
    await assert.rejects(adapter.listApartments(), { code: 'INVALID_RESPONSE' })
  }
  await assert.rejects(createApartmentApiAdapter(async () => apartment).getApartmentById(102), { code: 'INVALID_RESPONSE' })
  await assert.rejects(createApartmentApiAdapter(async () => [resident]).getResidentsByApartmentId(102), { code: 'INVALID_RESPONSE' })
})

test('invalid IDs never reach the transport', async () => {
  const adapter = createApartmentApiAdapter(() => { throw new Error('must not run') })
  for (const id of [-1, 0, 'abc', '101/residents', 1.5]) {
    await assert.rejects(adapter.getApartmentById(id), { status: 400 })
  }
})

test('400/401/403/500/network and abort propagate without mock fallback', async () => {
  for (const error of [new ApiError(400), new ApiError(401), new ApiError(403), new ApiError(500), new TypeError('offline'), new DOMException('aborted', 'AbortError')]) {
    const adapter = createApartmentApiAdapter(async () => { throw error })
    await assert.rejects(adapter.listApartments(), (caught) => caught === error)
  }
})

test('error UI distinguishes statuses and never displays raw server exception text', () => {
  const statuses = [400, 401, 403, 404, 500]
  const titles = statuses.map((status) => errorPresentation(new ApiError(status, { message: 'private-internal-marker' })).title)
  assert.equal(new Set(titles).size, statuses.length)
  assert.equal(errorPresentation(new ApiError(403)).retry, false)
  assert.equal(errorPresentation(new ApiError(500)).retry, true)
  assert.ok(!JSON.stringify(statuses.map((status) => errorPresentation(new ApiError(status, { message: 'private-internal-marker' })))).includes('private-internal-marker'))
  assert.match(errorPresentation(new ApiError(401), { login: true }).message, /mật khẩu/)
})

test('T8 contract chain: T6 login -> T7 search/detail/residents sends Bearer via the existing client (simulated HTTP)', async () => {
  const calls = []
  const client = createAuthClient(async (path, options) => {
    calls.push([path, options])
    if (path.endsWith('/login')) return json({ accessToken: 't'.repeat(43), tokenType: 'Bearer', expiresIn: 1800, user: { id: 1, username: 'test-user', role: 'BQL' } })
    if (path.endsWith('/residents')) return json([resident])
    return json(path.endsWith('/101') ? apartment : [apartment])
  })
  const session = createAuthSession(client)
  const adapter = createApartmentApiAdapter(session.request)
  await session.login('test-user', 'test-only-password')
  assert.deepEqual(await adapter.searchApartments(' a101 '), [apartment])
  assert.deepEqual(await adapter.getApartmentById(101), apartment)
  assert.deepEqual(await adapter.getResidentsByApartmentId(101), [resident])
  assert.ok(calls.slice(1).every(([, options]) => options.headers.get('Authorization') === 'Bearer ' + 't'.repeat(43)))
  session.logout()
  assert.equal(client.currentUser(), null)
})

test('HT3.05: resident writes use correct routes, methods and payloads', async () => {
  const calls = []
  const signal = new AbortController().signal

  const adapter = createApartmentApiAdapter(async (path, options) => {
    const body = JSON.parse(options.body)

    calls.push([path, options.method, body, options.signal])

    if (path.endsWith('/move-out')) {
      return {
        ...resident,
        status: 'MOVED_OUT',
        movedOutOn: body.movedOutOn,
        version: body.version + 1,
      }
    }

    return {
      ...resident,
      ...body,
      version: options.method === 'PATCH' ? body.version + 1 : 0,
    }
  })

  assert.equal((await adapter.createResident(
    101,
    { fullName: 'Resident C', phone: null, isHead: false },
    { signal },
  )).version, 0)

  assert.equal((await adapter.updateResident(
    1001,
    { isHead: true, version: 0 },
    { signal },
  )).version, 1)

  assert.equal((await adapter.moveOutResident(
    1001,
    { movedOutOn: '2026-12-12', version: 1 },
    { signal },
  )).version, 2)

  assert.deepEqual(calls, [
    [
      '/api/v1/apartments/101/residents',
      'POST',
      { fullName: 'Resident C', phone: null, isHead: false },
      signal,
    ],
    [
      '/api/v1/residents/1001',
      'PATCH',
      { isHead: true, version: 0 },
      signal,
    ],
    [
      '/api/v1/residents/1001/move-out',
      'POST',
      { movedOutOn: '2026-12-12', version: 1 },
      signal,
    ],
  ])
})

test('HT3.05: resident reads preserve household and movement fields', async () => {
  const movedOut = {
    ...resident,
    id: 1002,
    isHead: true,
    status: 'MOVED_OUT',
    movedOutOn: '2026-12-12',
  }

  const adapter = createApartmentApiAdapter(
    async () => [resident, movedOut],
  )

  assert.deepEqual(
    await adapter.getResidentsByApartmentId(101),
    [resident, movedOut],
  )
})

test('HT3.13: resident profile fields are kept and missing fields read as null', async () => {
  const profiled = { ...resident, gender: 'FEMALE', dateOfBirth: '1990-05-20', idNumber: '0001',
    relationship: 'Con', movedInOn: '2026-12-01' }
  const { gender, dateOfBirth, idNumber, relationship, movedInOn, ...legacy } = resident
  void gender; void dateOfBirth; void idNumber; void relationship; void movedInOn
  const adapter = createApartmentApiAdapter(async () => [profiled, legacy])
  assert.deepEqual(await adapter.getResidentsByApartmentId(101), [profiled, resident])
})

test('HT3.05: rejects invalid resident responses', async () => {
  for (const body of [
    { ...resident, gender: 'M' },
    { ...resident, idNumber: '123' },
    { ...resident, idNumber: '001090000001' },
    { ...resident, dateOfBirth: '20-05-1990' },
    { ...resident, status: 'UNKNOWN' },
    { ...resident, isHead: 'true' },
    { ...resident, apartmentId: 102 },
    { ...resident, status: 'MOVED_OUT', movedOutOn: null },
    { ...resident, version: undefined },
    { ...resident, version: -1 },
    { ...resident, version: 1.5 },
  ]) {
    const adapter = createApartmentApiAdapter(async () => [body])

    await assert.rejects(
      adapter.getResidentsByApartmentId(101),
      { code: 'INVALID_RESPONSE' },
    )
  }
})

test('HT3.05: resident write errors propagate without fallback', async () => {
  for (const status of [400, 401, 403, 404, 409, 500]) {
    const error = new ApiError(status)

    const adapter = createApartmentApiAdapter(async () => {
      throw error
    })

    await assert.rejects(
      adapter.createResident(101, { fullName: 'Test' }),
      (caught) => caught === error,
    )

    await assert.rejects(
      adapter.updateResident(1001, { isHead: true, version: 0 }),
      (caught) => caught === error,
    )

    await assert.rejects(
      adapter.moveOutResident(1001, {
        movedOutOn: '2026-12-12',
        version: 0,
      }),
      (caught) => caught === error,
    )
  }
})
