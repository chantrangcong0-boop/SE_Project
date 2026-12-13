import test from 'node:test'
import assert from 'node:assert/strict'
import { createStatisticsApi } from './statisticsApi.js'

export const overview = {
  asOf: '2026-12-12', apartmentCount: 20, occupiedApartmentCount: 19, residentCount: 45,
  residentsByGender: { MALE: 20, FEMALE: 22, OTHER: 0, UNKNOWN: 3 },
  residentsByAge: { UNDER_18: 9, FROM_18_TO_59: 30, FROM_60: 4, UNKNOWN: 2 },
  activeRegistrations: { TEMP_RESIDENCE: 1, TEMP_ABSENCE: 2 },
  activeVehicles: { MOTORBIKE: 10, CAR: 5, BICYCLE: 0 },
  collection: [{ periodId: 1, periodCode: '2026-11', status: 'OPEN', receivableCount: 20,
    dueVndExact: '9800000', paidVndExact: '4900000' }],
  donations: [{ campaignId: 1, code: 'QUY', name: 'Quỹ', status: 'OPEN', donationCount: 3, totalVndExact: '900000' }],
}

test('HT3.15: đọc số liệu thống kê đúng đường dẫn', async () => {
  const calls = []
  const api = createStatisticsApi(async (path) => { calls.push(path); return overview })
  assert.deepEqual(await api.overview(), overview)
  assert.deepEqual(calls, ['/api/v1/statistics/overview'])
})

test('HT3.15: từ chối số liệu sai kiểu', async () => {
  for (const value of [null, { ...overview, residentCount: -1 },
    { ...overview, occupiedApartmentCount: 21 },
    { ...overview, activeVehicles: { MOTORBIKE: 1 } },
    { ...overview, collection: [{ ...overview.collection[0], paidVndExact: 1 }] }]) {
    const api = createStatisticsApi(async () => value)
    await assert.rejects(api.overview(), { code: 'INVALID_RESPONSE' })
  }
})
