import test from 'node:test'
import assert from 'node:assert/strict'
import { parseBillingResponse } from './billingDto.js'
import { hasIssuableItems, money, issuedTime, vietnamTime } from '../components/billingPresentation.js'
import { errorPresentation } from './errorPresentation.js'

test('C-06: issuing requires at least one item and no preview issues', () => {
  const item = { apartmentId: 101, amountVndExact: '35000' }
  const issue = { apartmentId: 102, message: 'Thiếu chỉ số' }
  assert.equal(hasIssuableItems(null), false)
  assert.equal(hasIssuableItems({ items: [], issues: [], skipped: [{ apartmentId: 102 }] }), false)
  assert.equal(hasIssuableItems({ items: [item], issues: [issue] }), false)
  assert.equal(hasIssuableItems({ items: [item], issues: [] }), true)
})

test('rejects malformed billing rows before rendering and retains exact amounts', () => {
  const path = '/api/v1/receivables?periodId=1'
  const row = {
    id: 1, apartmentId: 101, apartmentCode: 'A101', areaM2: null, amountVndExact: '9007199254740999',
    periodId: 1, periodCode: '2026-10', feeTypeId: 1, feeCode: 'DEMO', unitPriceVnd: 7000,
    calculationMethod: 'fixed', rateId: 1, issuedBy: 1, issuedAt: '2026-11-30T12:00:00Z', status: 'UNPAID',
  }
  assert.deepEqual(parseBillingResponse(path, [row]), [row])
  for (const value of [null, {}, [null], [{ ...row, amountVndExact: '3.14' }], [{ ...row, issuedAt: 'bad' }]]) {
    assert.throws(() => parseBillingResponse(path, value), { code: 'INVALID_RESPONSE' })
  }
  assert.equal(money(row.amountVndExact), '9.007.199.254.740.999 đ')
  assert.equal(money('invalid'), '—')
  assert.equal(issuedTime('invalid'), '—')
})

const balanceRow = {
  receivableId: 11, periodId: 1, periodCode: '2026-10', feeTypeId: 1, feeCode: 'DEMO-AREA', apartmentId: 101,
  apartmentCode: 'A101', receivableAmountVndExact: '490000', paidVndExact: '0', remainingVndExact: '490000',
  paymentStatus: 'UNPAID',
}
const paidStates = [
  ['0', '490000', 'UNPAID'], ['300000', '190000', 'PARTIALLY_PAID'], ['490000', '0', 'PAID'],
]

test('accepts the three A101 balance states from the read contract and keeps exact digits', () => {
  const path = '/api/v1/receivables/balances?periodId=1'
  for (const [paidVndExact, remainingVndExact, paymentStatus] of paidStates) {
    const rows = [{ ...balanceRow, paidVndExact, remainingVndExact, paymentStatus }]
    assert.deepEqual(parseBillingResponse(path, rows), rows)
  }
  const large = { ...balanceRow, receivableAmountVndExact: '9007199254740993', paidVndExact: '1', remainingVndExact: '9007199254740992' }
  large.paymentStatus = 'PARTIALLY_PAID'
  assert.deepEqual(parseBillingResponse(path, [large]), [large])
  assert.deepEqual(parseBillingResponse(path, []), [])
})

test('rejects balances whose numbers or status contradict each other instead of showing them', () => {
  const path = '/api/v1/receivables/balances?periodId=1'
  const wrong = [
    { remainingVndExact: '1' },
    { paidVndExact: '300000' },
    { paymentStatus: 'PAID' },
    { paymentStatus: 'SETTLED' },
    { paidVndExact: '300000.5', remainingVndExact: '189999.5' },
    { paidVndExact: -1, remainingVndExact: '490001' },
    { receivableId: 0 },
    { apartmentCode: '' },
  ]
  for (const change of wrong) {
    assert.throws(() => parseBillingResponse(path, [{ ...balanceRow, ...change }]), { code: 'INVALID_RESPONSE' }, JSON.stringify(change))
  }
  for (const value of [null, {}, balanceRow, [null]]) {
    assert.throws(() => parseBillingResponse(path, value), { code: 'INVALID_RESPONSE' })
  }
  assert.throws(() => parseBillingResponse(path, [balanceRow], 'POST'), { code: 'INVALID_RESPONSE' })
})

const recordedReply = {
  paymentId: 1, receiptCode: 'PT-DEMO-01', paymentMethod: 'CASH', receivableAmountVndExact: '490000', paymentAmountVndExact: '300000',
  paidVndExact: '300000', remainingVndExact: '190000', paymentStatus: 'PARTIALLY_PAID',
}

test('accepts the record-payment reply and rejects one that does not add up', () => {
  const path = '/api/v1/receivables/11/payments'
  assert.deepEqual(parseBillingResponse(path, recordedReply, 'POST'), recordedReply)
  const settled = { ...recordedReply, paymentMethod: 'TRANSFER', paymentAmountVndExact: '190000', paidVndExact: '490000', remainingVndExact: '0', paymentStatus: 'PAID' }
  assert.deepEqual(parseBillingResponse(path, settled, 'POST'), settled)
  const wrong = [
    { paymentAmountVndExact: '0' },
    { paymentAmountVndExact: '300001' },
    { remainingVndExact: '190001' },
    { paymentStatus: 'PAID' },
    { paymentStatus: 'UNPAID' },
    { receiptCode: '' },
    { paymentMethod: undefined },
    { paymentMethod: 'CARD' },
    { paymentId: 'x' },
  ]
  for (const change of wrong) {
    assert.throws(() => parseBillingResponse(path, { ...recordedReply, ...change }, 'POST'), { code: 'INVALID_RESPONSE' }, JSON.stringify(change))
  }
  assert.throws(() => parseBillingResponse(path, [recordedReply], 'POST'), { code: 'INVALID_RESPONSE' })
  assert.throws(() => parseBillingResponse(path, recordedReply, 'GET'), { code: 'INVALID_RESPONSE' })
})

test('a billing target conflict produces a domain message instead of a network retry', () => {
  const error = errorPresentation({ status: 409, code: 'APARTMENT_HAS_BILLING_TARGETS' })
  assert.match(error.message, /phạm vi tính phí/)
  assert.equal(error.retry, false)
})

test('each apartment delete conflict names the blocking link', () => {
  const cases = {
    APARTMENT_HAS_VEHICLES: /phương tiện/,
    APARTMENT_HAS_DONATIONS: /đóng góp/,
    APARTMENT_HAS_RESIDENT_HISTORY: /lịch sử biến động/,
    APARTMENT_IN_USE: /tham chiếu/,
  }
  for (const [code, pattern] of Object.entries(cases)) {
    const error = errorPresentation({ status: 409, code })
    assert.match(error.message, pattern)
    assert.doesNotMatch(error.message, /chưa có cư dân/)
    assert.equal(error.retry, false)
  }
})

test('payment and donation times use the Vietnam calendar day', () => {
  assert.match(vietnamTime('2026-10-20T03:10:00.123456Z'), /^10:10 20\/10\/2026$/)
  assert.equal(vietnamTime('2026-12-31T17:05:00Z'), '00:05 01/01/2027')
  assert.equal(vietnamTime('invalid'), '—')
  assert.equal(vietnamTime(null), '—')
})

test('closing a period accepts only a CLOSED reply to a POST', () => {
  const path = '/api/v1/billing/periods/2/close'
  const reply = { periodCode: '2026-10', status: 'CLOSED' }
  assert.deepEqual(parseBillingResponse(path, reply, 'POST'), reply)
  for (const value of [null, {}, { ...reply, status: 'OPEN' }, { ...reply, periodCode: '' }]) {
    assert.throws(() => parseBillingResponse(path, value, 'POST'), { code: 'INVALID_RESPONSE' }, JSON.stringify(value))
  }
  assert.throws(() => parseBillingResponse(path, reply, 'GET'), { code: 'INVALID_RESPONSE' })
})

test('HT3.12: chấp nhận cách tính theo số lượng, cột quantity và danh sách skipped', () => {
  const preview = {
    periodId: 1, periodCode: '2026-12', feeTypeId: 3, feeCode: 'GUI-XE-MAY', calculationMethod: 'per_motor',
    rateId: 3, unitPriceVnd: 70000, rateDate: '2026-12-12', totalVndExact: '140000', previewKey: 'a'.repeat(64),
    items: [{ apartmentId: 101, apartmentCode: 'A101', areaM2: null, quantity: 2, amountVndExact: '140000' }],
    issues: [], skipped: [{ apartmentId: 102, apartmentCode: 'A102', reason: 'Không có xe đang gửi.' }],
  }
  assert.deepEqual(parseBillingResponse('/api/v1/receivables/preview', preview, 'POST'), preview)
  for (const value of [{ ...preview, calculationMethod: 'per_truck' },
    { ...preview, items: [{ ...preview.items[0], quantity: 0 }] },
    { ...preview, skipped: [{ apartmentId: 102 }] }]) {
    assert.throws(() => parseBillingResponse('/api/v1/receivables/preview', value, 'POST'), { code: 'INVALID_RESPONSE' })
  }
})

test('E-05: fees, periods and saved rates carry the version a form sends back', () => {
  const fee = { id: 1, code: 'DEMO', name: 'Phí', calculationMethod: 'per_m2', active: true, version: 2 }
  assert.deepEqual(parseBillingResponse('/api/v1/billing/fees', [fee]), [fee])
  for (const version of [undefined, -1, 1.5, '2']) {
    assert.throws(() => parseBillingResponse('/api/v1/billing/fees', [{ ...fee, version }]), { code: 'INVALID_RESPONSE' })
  }
  const rate = { id: 3, feeTypeId: 1, unitPriceVnd: 7000, effectiveFrom: '2026-01-01', effectiveTo: null }
  assert.deepEqual(parseBillingResponse('/api/v1/billing/fees/1/rates', [rate]), [rate])
  assert.deepEqual(parseBillingResponse('/api/v1/billing/fees/1/rates/3', { ...rate, feeVersion: 3 }, 'PATCH'),
    { ...rate, feeVersion: 3 })
  assert.throws(() => parseBillingResponse('/api/v1/billing/fees/1/rates/3', rate, 'PATCH'), { code: 'INVALID_RESPONSE' })
  const { version: _omitted, ...periodFee } = fee
  const period = {
    id: 1, periodCode: '2026-10', startsOn: '2026-10-01', endsBefore: '2026-11-01', status: 'OPEN', version: 4,
    scopeVersion: '00000000-0000-0000-0000-000000000000',
    fees: [{ ...periodFee, issued: false, targets: [{ id: 101, code: 'A101' }] }],
  }
  assert.deepEqual(parseBillingResponse('/api/v1/billing/periods/1', period), period)
  assert.throws(() => parseBillingResponse('/api/v1/billing/periods/1', { ...period, version: null }), { code: 'INVALID_RESPONSE' })
})
