import test from 'node:test'
import assert from 'node:assert/strict'
import { createBillingActionsApi } from './billingActionsApi.js'

test('HT3.16: lưu chỉ số bỏ qua ô trống và chặn giá trị sai', async () => {
  const calls = []
  const api = createBillingActionsApi(async (path, options) => {
    calls.push([path, JSON.parse(options.body)])
    return [{ apartmentId: 101, apartmentCode: 'A101', quantity: '120.5' }]
  })
  await api.saveReadings(1, 3, [{ apartmentId: 101, quantity: '120,5' }, { apartmentId: 102, quantity: '' }])
  assert.deepEqual(calls, [['/api/v1/billing/periods/1/fees/3/readings',
    { readings: [{ apartmentId: 101, quantity: '120.5' }] }]])
  await assert.rejects(api.saveReadings(1, 3, [{ apartmentId: 101, quantity: '-1' }]), { field: 'readings' })
  const broken = createBillingActionsApi(async () => [{ apartmentId: 101, apartmentCode: 'A101', quantity: 5 }])
  await assert.rejects(broken.readings(1, 3), { code: 'INVALID_RESPONSE' })
})
