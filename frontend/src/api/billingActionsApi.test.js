import test from 'node:test'
import assert from 'node:assert/strict'
import { changedUtilityReadings, createBillingActionsApi, utilityReadingDraft } from './billingActionsApi.js'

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

test('C-02: saving a stale form preserves readings on unedited apartments', async () => {
  const opened = [{ apartmentId: 101, quantity: '10' }, { apartmentId: 102, quantity: '20' }]
  const saved = new Map([[101, '12'], [102, '20']])
  const api = createBillingActionsApi(async (_path, options) => {
    for (const { apartmentId, quantity } of JSON.parse(options.body).readings) saved.set(apartmentId, quantity)
    return [...saved].map(([apartmentId, quantity]) => ({ apartmentId, quantity, apartmentCode: 'A' + apartmentId }))
  })
  assert.deepEqual(changedUtilityReadings(opened, { 101: '10,00', 102: '20' }), [])
  await api.saveReadings(1, 3, changedUtilityReadings(opened, { 101: '10', 102: '25' }))
  assert.deepEqual([...saved.values()], ['12', '25'])
  assert.deepEqual(changedUtilityReadings([{ apartmentId: 103, quantity: null }], { 103: '0' }),
    [{ apartmentId: 103, quantity: '0' }])
})

test('E-11: only saved or reverted utility readings are ready to issue', () => {
  const rows = [{ apartmentId: 101, quantity: '12' }, { apartmentId: 102, quantity: null }]
  assert.deepEqual(utilityReadingDraft(rows, { 101: '12,00', 102: '' }), {
    changes: [], hasClearedReading: false, hasPendingChanges: false,
  })
  assert.deepEqual(utilityReadingDraft(rows, { 101: '', 102: '' }), {
    changes: [], hasClearedReading: true, hasPendingChanges: true,
  })
  assert.deepEqual(utilityReadingDraft(rows, { 101: '13', 102: '0' }), {
    changes: [{ apartmentId: 101, quantity: '13' }, { apartmentId: 102, quantity: '0' }],
    hasClearedReading: false,
    hasPendingChanges: true,
  })
})
