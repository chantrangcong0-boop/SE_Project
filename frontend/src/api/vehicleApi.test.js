import test from 'node:test'
import assert from 'node:assert/strict'
import { createVehicleApi, normalizeVehiclePlate, vehicleToday } from './vehicleApi.js'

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
  await api.register(101, { vehicleType: 'MOTORBIKE', plateNumber: ' 29x1  123.45 ', description: '', registeredOn: '' })
  await api.remove(41, '2026-12-10')
  assert.deepEqual(calls, [
    ['/api/v1/apartments/101/vehicles', undefined],
    ['/api/v1/apartments/101/vehicles', { vehicleType: 'MOTORBIKE', plateNumber: '29X1-123.45', description: null, registeredOn: null }],
    ['/api/v1/vehicles/41/remove', { removedOn: '2026-12-10' }],
  ])
})

test('B-07: chuẩn hóa biển số ở client giống dạng hiển thị của backend', () => {
  assert.equal(normalizeVehiclePlate(' 29a\t123.45 '), '29A-123.45')
  assert.equal(normalizeVehiclePlate('29a12345'), '29A12345')
  assert.equal(normalizeVehiclePlate('   '), '')
})

test('HT3.14: từ chối phản hồi xe sai kiểu', async () => {
  for (const row of [{ ...vehicle, vehicleType: 'TRUCK' }, { ...vehicle, plateNumber: null },
    { ...vehicle, status: 'REMOVED' }, { ...vehicle, apartmentId: 102 }]) {
    const api = createVehicleApi(async () => [row])
    await assert.rejects(api.list(101), { code: 'INVALID_RESPONSE' })
  }
})

test('B-06: từ chối ngày xe sau hôm nay và vẫn chấp nhận hôm nay', async () => {
  const currentDay = vehicleToday()
  const tomorrow = new Date(`${currentDay}T00:00:00Z`)
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  const futureDay = tomorrow.toISOString().slice(0, 10)
  let requests = 0
  const api = createVehicleApi(async (path) => {
    requests += 1
    return path.endsWith('/remove')
      ? { ...vehicle, status: 'REMOVED', removedOn: currentDay }
      : { ...vehicle, registeredOn: currentDay }
  })

  await assert.rejects(api.register(101, {
    vehicleType: 'MOTORBIKE', plateNumber: '29X1-12345', description: '', registeredOn: futureDay,
  }), { code: 'VALIDATION_ERROR', field: 'registeredOn' })
  await assert.rejects(api.remove(41, futureDay), { code: 'VALIDATION_ERROR', field: 'removedOn' })
  assert.equal(requests, 0)

  await api.register(101, {
    vehicleType: 'MOTORBIKE', plateNumber: '29X1-12345', description: '', registeredOn: currentDay,
  })
  await api.remove(41, currentDay)
  assert.equal(requests, 2)
})
