import test from 'node:test'
import assert from 'node:assert/strict'
import { createDonationApi } from './donationApi.js'

const campaign = { id: 5, code: 'QUY', name: 'Quỹ', description: null, startsOn: '2026-12-01', endsOn: null,
  status: 'OPEN', donationCount: 0, apartmentCount: 0, totalVndExact: '0' }
const donation = { id: 9, campaignId: 5, apartmentId: 101, apartmentCode: 'A101', amountVndExact: '500000',
  paymentMethod: 'CASH', contributorName: null, note: null, recordedAt: '2026-12-12T01:00:00Z' }

test('HT3.16: ghi nhận đóng góp có mã yêu cầu và số tiền chính xác', async () => {
  const calls = []
  const api = createDonationApi(async (path, options = {}) => {
    calls.push([path, options.body && JSON.parse(options.body)])
    return options.method === 'POST' ? donation : [campaign]
  }, () => 'req-1')
  assert.deepEqual(await api.campaigns(), [campaign])
  await api.record(5, { apartmentId: '101', amountVndExact: '500.000', paymentMethod: 'CASH', contributorName: ' ' })
  assert.deepEqual(calls[1], ['/api/v1/donations/campaigns/5/donations', { apartmentId: 101, amountVndExact: '500000',
    paymentMethod: 'CASH', contributorName: null, note: null, clientRequestId: 'req-1' }])
  await assert.rejects(api.record(5, { apartmentId: 101, amountVndExact: '0', paymentMethod: 'CASH' }),
    { field: 'amountVndExact' })
  assert.equal(calls.length, 2)
})

test('HT3.16: gửi lại khi chưa rõ kết quả dùng đúng mã yêu cầu cũ', async () => {
  const ids = []
  const outcomes = [new TypeError('mất mạng'), { status: 409, code: 'DUPLICATE_REQUEST' }, null, null]
  let made = 0
  const api = createDonationApi(async (path, options) => {
    ids.push(JSON.parse(options.body).clientRequestId)
    const failure = outcomes.shift()
    if (failure) throw failure
    return donation
  }, () => `req-${++made}`)
  const input = { apartmentId: 101, amountVndExact: '500000', paymentMethod: 'CASH' }
  await assert.rejects(api.record(5, input))
  await assert.rejects(api.record(5, input))
  await api.record(5, input)
  await api.record(5, input)
  assert.deepEqual(ids, ['req-1', 'req-1', 'req-2', 'req-3'])
})

test('HT3.16: từ chối phản hồi đợt đóng góp sai kiểu', async () => {
  for (const row of [{ ...campaign, status: 'DRAFT' }, { ...campaign, totalVndExact: 0 }]) {
    const api = createDonationApi(async () => [row])
    await assert.rejects(api.campaigns(), { code: 'INVALID_RESPONSE' })
  }
})
