import test from 'node:test'
import assert from 'node:assert/strict'
import { createVehicleApi } from './vehicleApi.js'

const vehicle = { id: 41, apartmentId: 101, vehicleType: 'MOTORBIKE', plateNumber: '29X1-12345', description: null,
  status: 'ACTIVE', registeredOn: '2026-12-01', removedOn: null }

test('HT3.14: đọc, đăng ký và thôi gửi xe với payload đúng', async () => {
  const calls = []
  const api = createVehicleApi(async (path, options = {}) => {
    calls.push([path, options.body && JSON.parse(options.body)])
    if (path.endsWith('/remove')) return { ...vehicle, status: 'REMOVED', removedOn: '2026-12-10' }
    return options.method === 'POST' ? vehicle : [vehicle]
  })
  assert.deepEqual(await api.list(101), [vehicle])
  await api.register(101, { vehicleType: 'MOTORBIKE', plateNumber: ' 29X1-12345 ', description: '', registeredOn: '' })
  await api.remove(41, '2026-12-10')
  assert.deepEqual(calls, [
    ['/api/v1/apartments/101/vehicles', undefined],
    ['/api/v1/apartments/101/vehicles', { vehicleType: 'MOTORBIKE', plateNumber: '29X1-12345', description: null, registeredOn: null }],
    ['/api/v1/vehicles/41/remove', { removedOn: '2026-12-10' }],
  ])
})

test('HT3.14: từ chối phản hồi xe sai kiểu', async () => {
  for (const row of [{ ...vehicle, vehicleType: 'TRUCK' }, { ...vehicle, plateNumber: null },
    { ...vehicle, status: 'REMOVED' }, { ...vehicle, apartmentId: 102 }]) {
    const api = createVehicleApi(async () => [row])
    await assert.rejects(api.list(101), { code: 'INVALID_RESPONSE' })
  }
})
