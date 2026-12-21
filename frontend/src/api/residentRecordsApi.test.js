import test from 'node:test'
import assert from 'node:assert/strict'
import { createResidentRecordsApi } from './residentRecordsApi.js'

const registration = {
  id: 31, residentId: 1001, residentName: 'Cư dân mẫu', apartmentId: 101, kind: 'TEMP_ABSENCE',
  startsOn: '2026-12-01', endsOn: null, address: 'Đà Nẵng', reason: 'Công tác', createdAt: '2026-12-01T01:00:00Z',
}
const event = {
  id: 5, residentId: 1001, residentName: 'Cư dân mẫu', eventType: 'MOVED_IN', occurredOn: '2026-01-01',
  detail: null, recordedAt: '2026-01-01T01:00:00Z',
}

test('HT3.13: đọc tạm trú/tạm vắng và lịch sử theo căn hộ', async () => {
  const calls = []
  const api = createResidentRecordsApi(async (path) => {
    calls.push(path)
    return path.endsWith('/registrations') ? [registration] : [event]
  })
  assert.deepEqual(await api.registrations(101), [registration])
  assert.deepEqual(await api.history(101), [event])
  assert.deepEqual(calls, ['/api/v1/apartments/101/registrations', '/api/v1/apartments/101/resident-events'])
})

test('HT3.13: gửi đúng payload khi đăng ký và kết thúc', async () => {
  const calls = []
  const api = createResidentRecordsApi(async (path, options) => {
    calls.push([path, JSON.parse(options.body)])
    return path.endsWith('/end') ? { ...registration, endsOn: '2026-12-20' } : registration
  })
  await api.register(1001, { kind: 'TEMP_ABSENCE', startsOn: '2026-12-01', endsOn: '', address: ' Đà Nẵng ', reason: ' Công tác ' })
  await api.end(31, '2026-12-20')
  assert.deepEqual(calls, [
    ['/api/v1/residents/1001/registrations', { kind: 'TEMP_ABSENCE', startsOn: '2026-12-01', endsOn: null, address: 'Đà Nẵng', reason: 'Công tác' }],
    ['/api/v1/registrations/31/end', { endedOn: '2026-12-20' }],
  ])
})

test('HT3.13: từ chối phản hồi sai kiểu', async () => {
  for (const body of [[{ ...registration, kind: 'OTHER' }], [{ ...registration, apartmentId: 102 }],
    [{ ...registration, endsOn: '2026-11-01' }], {}]) {
    const api = createResidentRecordsApi(async () => body)
    await assert.rejects(api.registrations(101), { code: 'INVALID_RESPONSE' })
  }
  const api = createResidentRecordsApi(async () => [{ ...event, eventType: 'DELETED' }])
  await assert.rejects(api.history(101), { code: 'INVALID_RESPONSE' })
})

test('QĐ-V2-09: hủy khai báo gọi đúng đường dẫn và kiểm phản hồi', async () => {
  const row = { id: 31, residentId: 1001, residentName: 'A', apartmentId: 101, kind: 'TEMP_ABSENCE',
    startsOn: '2026-12-31', endsOn: '2026-12-31', address: null, reason: 'Nhầm', createdAt: '2026-12-21T01:00:00Z' }
  const calls = []
  const api = createResidentRecordsApi(async (path, options) => { calls.push([path, options.method]); return row })
  assert.equal(await api.cancel(31), row)
  assert.deepEqual(calls, [['/api/v1/registrations/31/cancel', 'POST']])
  const wrong = createResidentRecordsApi(async () => ({ ...row, endsOn: null }))
  await assert.rejects(wrong.cancel(31), { code: 'INVALID_RESPONSE' })
})
