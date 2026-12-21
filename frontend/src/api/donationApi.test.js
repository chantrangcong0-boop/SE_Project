import test from 'node:test'
import assert from 'node:assert/strict'
import { authSession } from '../auth/authSession.js'
import { campaignWindowNotice, createDonationApi, isDonationOutcomeUnknown } from './donationApi.js'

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

test('A-01: báo lỗi tại ô số tiền trước khi tạo mã yêu cầu hoặc gửi đóng góp sai', async () => {
  let requests = 0
  let ids = 0
  const api = createDonationApi(async () => {
    requests++
    return donation
  }, () => `req-${++ids}`)
  for (const amountVndExact of [
    '500000.00', '1.5', '100.50', '30,5', '1.00.0', '500 000', '0', '0100', '1.000.000.000.000.000.000',
  ]) {
    await assert.rejects(api.record(5, { apartmentId: 101, amountVndExact, paymentMethod: 'CASH' }),
      { status: 400, code: 'VALIDATION_ERROR', field: 'amountVndExact' }, amountVndExact)
  }
  assert.equal(requests, 0)
  assert.equal(ids, 0)
})

test('A-01: gửi số tiền 18 chữ số dưới dạng chuỗi chính xác', async () => {
  const api = createDonationApi(async (path, { body }) => {
    const { amountVndExact } = JSON.parse(body)
    assert.equal(amountVndExact, '999999999999999999')
    return { ...donation, amountVndExact }
  }, () => 'req-1')
  await api.record(5, { apartmentId: 101, amountVndExact: '999.999.999.999.999.999', paymentMethod: 'CASH' })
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

test('E-03 / CX-10-01: cùng kế toán đăng nhập lại sau 401 vẫn gửi mã của khoản chưa rõ kết quả', async (t) => {
  let user = { id: 7 }
  t.mock.method(authSession, 'getSnapshot', () => ({ user }))
  const ids = []
  let made = 0
  const api = createDonationApi(async (path, { body }) => {
    const { clientRequestId } = JSON.parse(body)
    ids.push(clientRequestId)
    if (ids.length === 1) throw new TypeError('mất phản hồi sau khi lưu')
    if (ids.length === 2) {
      user = null
      throw { status: 401 }
    }
    if (clientRequestId === ids[0]) throw { status: 409, code: 'DUPLICATE_REQUEST' }
    return donation
  }, () => `req-${++made}`)

  await assert.rejects(api.record(5, donation), TypeError)
  await assert.rejects(api.record(5, donation), { status: 401 })
  user = { id: 7 }
  await assert.rejects(api.record(5, { ...donation, amountVndExact: '500.000' }),
    { status: 409, code: 'DUPLICATE_REQUEST' })
  await api.record(5, donation)
  assert.deepEqual(ids, ['req-1', 'req-1', 'req-1', 'req-2'])
})

test('E-03 / CX-6-01: hai kế toán cùng tab có mã riêng cho cùng nội dung đóng góp', async (t) => {
  let userId = 7
  t.mock.method(authSession, 'getSnapshot', () => ({ user: { id: userId } }))
  const ids = []
  let made = 0
  const api = createDonationApi(async (path, { body }) => {
    ids.push(JSON.parse(body).clientRequestId)
    if (ids.length === 1) throw { status: 503 }
    return donation
  }, () => `req-${++made}`)

  await assert.rejects(api.record(5, donation), { status: 503 })
  userId = 8
  await api.record(5, donation)
  userId = 7
  await api.record(5, donation)
  assert.deepEqual(ids, ['req-1', 'req-2', 'req-1'])
})

for (const status of [201, 400, 503]) {
  test(`A-02: gửi lại A giữ mã cũ khi khoản B xen giữa trả HTTP ${status}`, async () => {
    const ids = []
    let made = 0
    const api = createDonationApi(async (path, { body }) => {
      const { clientRequestId, apartmentId } = JSON.parse(body)
      ids.push(clientRequestId)
      if (ids.length === 1) throw new TypeError('mất phản hồi sau khi lưu A')
      if (ids.length === 2 && status !== 201) throw { status }
      if (clientRequestId === ids[0]) throw { status: 409, code: 'DUPLICATE_REQUEST' }
      return { ...donation, apartmentId, apartmentCode: `A${apartmentId}` }
    }, () => `req-${++made}`)
    const a = { apartmentId: 101, amountVndExact: '500000', paymentMethod: 'CASH' }
    const b = { ...a, apartmentId: 102 }

    await assert.rejects(api.record(5, a), TypeError)
    if (status === 201) await api.record(5, b)
    else await assert.rejects(api.record(5, b), { status })
    await assert.rejects(api.record(5, { ...a, amountVndExact: '500.000', note: ' ' }),
      { status: 409, code: 'DUPLICATE_REQUEST' })
    await api.record(5, b)
    assert.deepEqual(ids, ['req-1', 'req-2', 'req-1', status === 503 ? 'req-2' : 'req-3'])
  })
}

test('A-02: phản hồi đến muộn không xóa mã của lần ghi mới cùng nội dung', async () => {
  const ids = []
  let made = 0
  let finishFirst
  const api = createDonationApi(async (path, { body }) => {
    ids.push(JSON.parse(body).clientRequestId)
    if (ids.length === 1) return new Promise((resolve) => { finishFirst = resolve })
    if (ids.length === 2) throw { status: 409, code: 'DUPLICATE_REQUEST' }
    if (ids.length === 3) throw new TypeError('mất mạng')
    return donation
  }, () => `req-${++made}`)
  const input = { apartmentId: 101, amountVndExact: '500000', paymentMethod: 'CASH' }

  const first = api.record(5, input)
  await assert.rejects(api.record(5, input), { status: 409, code: 'DUPLICATE_REQUEST' })
  await assert.rejects(api.record(5, input), TypeError)
  finishFirst(donation)
  await first
  await api.record(5, input)
  assert.deepEqual(ids, ['req-1', 'req-1', 'req-2', 'req-2'])
})

test('A-03: thiếu randomUUID thì dùng getRandomValues và giữ mã khi gửi lại', async (t) => {
  let generated = 0
  t.mock.getter(globalThis, 'crypto', () => ({ getRandomValues: (bytes) => bytes.fill(++generated) }))
  const ids = []
  const api = createDonationApi(async (path, { body }) => {
    ids.push(JSON.parse(body).clientRequestId)
    if (ids.length === 1) throw new TypeError('mất mạng')
    return donation
  })

  await assert.rejects(api.record(5, donation), isDonationOutcomeUnknown)
  await api.record(5, donation)
  await api.record(5, donation)
  assert.equal(generated, 2)
  assert.match(ids[0], /^[A-Za-z0-9_-]{1,128}$/)
  assert.ok(ids[0].endsWith('01'.repeat(16)))
  assert.equal(ids[1], ids[0])
  assert.notEqual(ids[2], ids[0])
})

test('A-03: không tạo được mã thì báo chưa gửi, không gọi POST', async (t) => {
  t.mock.getter(globalThis, 'crypto', () => ({}))
  const send = t.mock.fn()
  const api = createDonationApi(send)

  await assert.rejects(api.record(5, donation), (error) => {
    assert.equal(isDonationOutcomeUnknown(error), false)
    assert.match(error.message, /chưa được gửi/i)
    return true
  })
  assert.equal(send.mock.callCount(), 0)
})

test('HT3.16: từ chối phản hồi đợt đóng góp sai kiểu', async () => {
  for (const row of [{ ...campaign, status: 'DRAFT' }, { ...campaign, totalVndExact: 0 }]) {
    const api = createDonationApi(async () => [row])
    await assert.rejects(api.campaigns(), { code: 'INVALID_RESPONSE' })
  }
})

test('QĐ-V2-12: báo khi đợt chưa bắt đầu hoặc đã qua ngày kết thúc', () => {
  const campaign = { startsOn: '2026-12-10', endsOn: '2026-12-20' }
  assert.match(campaignWindowNotice(campaign, '2026-12-09'), /chưa bắt đầu/)
  assert.equal(campaignWindowNotice(campaign, '2026-12-10'), '')
  assert.equal(campaignWindowNotice(campaign, '2026-12-20'), '')
  assert.match(campaignWindowNotice(campaign, '2026-12-21'), /qua ngày kết thúc/)
  assert.equal(campaignWindowNotice({ ...campaign, endsOn: null }, '2030-01-01'), '')
})
