import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createPaymentAttempts, isAlreadyRecorded, isOverBalance, isUnresolvedFailure, newPaymentRequestId, settleAttempt, startPaymentAttempt,
  validatePaymentAmount, validatePaymentMethod, paymentMethodLabel,
} from './paymentAmount.js'

// Sample (fake) A101 balances from the Sprint 3 draft: 490000 -> pay 300000 -> 190000 left -> pay 190000 -> 0.
const FRESH = '490000'
const AFTER_FIRST = '190000'

const codeOf = (input, remaining) => {
  const result = validatePaymentAmount(input, remaining)
  return result.ok ? 'OK' : result.code
}

test('amount validation rejects empty, zero, negative and non-whole input with a code and a message', () => {
  for (const input of ['', '   ', undefined, null]) assert.equal(codeOf(input, AFTER_FIRST), 'EMPTY')
  for (const input of ['0', '000', ' 0 ']) assert.equal(codeOf(input, AFTER_FIRST), 'NOT_POSITIVE')
  for (const input of ['-1', '-190000', '-0']) assert.equal(codeOf(input, AFTER_FIRST), 'NEGATIVE')
  for (const input of ['1.5', '1,5', '190000.00', '1.90.000', '0.500', '30,5', '190,000', 'abc', '19 000', '1e5', '+5', '１２']) {
    assert.equal(codeOf(input, AFTER_FIRST), 'INVALID_FORMAT', input)
  }
  const result = validatePaymentAmount('', AFTER_FIRST)
  assert.equal(typeof result.message, 'string')
  assert.ok(result.message.length > 0)
})

test('amount validation accepts a whole amount up to the remaining balance and returns the exact string', () => {
  assert.deepEqual(validatePaymentAmount('300000', FRESH), { ok: true, amountVndExact: '300000' })
  assert.deepEqual(validatePaymentAmount(' 190000 ', AFTER_FIRST), { ok: true, amountVndExact: '190000' })
  assert.deepEqual(validatePaymentAmount('1', AFTER_FIRST), { ok: true, amountVndExact: '1' })
  assert.deepEqual(validatePaymentAmount('0190000', AFTER_FIRST), { ok: true, amountVndExact: '190000' })
})

test('amount validation accepts thousands grouped with dots and sends plain digits', () => {
  assert.deepEqual(validatePaymentAmount('190.000', AFTER_FIRST), { ok: true, amountVndExact: '190000' })
  assert.deepEqual(validatePaymentAmount(' 1.000.000 ', '1000000'), { ok: true, amountVndExact: '1000000' })
  assert.equal(codeOf('200.000', AFTER_FIRST), 'EXCEEDS_REMAINING')
})

test('amount validation blocks an amount above the remaining balance and names the maximum', () => {
  const result = validatePaymentAmount('200000', AFTER_FIRST)
  assert.equal(result.ok, false)
  assert.equal(result.code, 'EXCEEDS_REMAINING')
  assert.match(result.message, /190\.000/)
  assert.equal(codeOf('190001', AFTER_FIRST), 'EXCEEDS_REMAINING')
  assert.equal(codeOf('9'.repeat(40), AFTER_FIRST), 'EXCEEDS_REMAINING')
})

test('amount validation refuses any payment once nothing is owed', () => {
  assert.equal(codeOf('1', '0'), 'NOTHING_OWED')
  assert.equal(codeOf('190000', '0'), 'NOTHING_OWED')
  assert.equal(codeOf('0', '0'), 'NOT_POSITIVE')
})

test('amount validation compares with BigInt so large amounts keep exact precision', () => {
  const remaining = '9007199254740993'
  assert.equal(codeOf('9007199254740993', remaining), 'OK')
  assert.equal(codeOf('9007199254740994', remaining), 'EXCEEDS_REMAINING')
  assert.equal(codeOf('9007199254740992', remaining), 'OK')
})

test('amount validation reports an unusable remaining balance instead of guessing', () => {
  for (const remaining of [undefined, null, '', '-5', '1.5', 190000, 'abc']) {
    assert.equal(codeOf('1', remaining), 'REMAINING_UNAVAILABLE')
  }
})

test('amount validation only sends values the write API accepts and stops at its 18 digit limit', () => {
  const apiAmount = /^[1-9][0-9]{0,17}$/ // PaymentWriteController AMOUNT, docs/sprint-3/payment-api.md
  const max = '9'.repeat(18)
  assert.deepEqual(validatePaymentAmount(max, max), { ok: true, amountVndExact: max })
  for (const [input, remaining] of [['300000', FRESH], ['0190000', AFTER_FIRST], ['1', '1'], [max, max]]) {
    assert.match(validatePaymentAmount(input, remaining).amountVndExact, apiAmount)
  }
  assert.equal(codeOf('1' + '0'.repeat(18), max), 'EXCEEDS_REMAINING')
  assert.equal(codeOf('1', '1' + '0'.repeat(18)), 'REMAINING_UNAVAILABLE')
})

test('the A101 demo sequence validates as 300000, then 200000 blocked, then 190000', () => {
  assert.equal(codeOf('300000', FRESH), 'OK')
  assert.equal(codeOf('200000', AFTER_FIRST), 'EXCEEDS_REMAINING')
  assert.equal(codeOf('190000', AFTER_FIRST), 'OK')
  assert.equal(codeOf('1', '0'), 'NOTHING_OWED')
})

test('request ids use randomUUID when available and getRandomValues otherwise, within the 128 character limit', () => {
  const withUuid = newPaymentRequestId({ randomUUID: () => '123e4567-e89b-12d3-a456-426614174000' })
  assert.equal(withUuid, 'req-123e4567-e89b-12d3-a456-426614174000')
  const withBytes = newPaymentRequestId({ getRandomValues: (bytes) => bytes.fill(171) })
  assert.equal(withBytes, 'req-' + 'ab'.repeat(16))
  for (const id of [withUuid, withBytes, newPaymentRequestId()]) {
    assert.ok(id.length <= 128)
    assert.equal(id, id.trim())
    assert.match(id, /^req-[0-9a-f-]+$/)
    assert.match(id, /^[A-Za-z0-9_-]{1,128}$/) // PaymentWriteController REQUEST_ID
  }
  assert.notEqual(newPaymentRequestId(), newPaymentRequestId())
})

test('request ids refuse to fall back to a non-random source', () => {
  assert.throws(() => newPaymentRequestId({}), /ngẫu nhiên/)
  assert.throws(() => newPaymentRequestId(null), /ngẫu nhiên/)
})

test('a new confirmation gets a new request id, a retry of an unresolved attempt keeps it', () => {
  let counter = 0
  const makeId = () => `req-test-${++counter}`
  const first = startPaymentAttempt(null, '300000', makeId)
  assert.deepEqual(first, { amountVndExact: '300000', clientRequestId: 'req-test-1', unresolved: false })

  const unresolved = { ...first, unresolved: true }
  assert.equal(startPaymentAttempt(unresolved, '300000', makeId), unresolved)
  assert.equal(counter, 1)

  const changedAmount = startPaymentAttempt(unresolved, '250000', makeId)
  assert.deepEqual(changedAmount, { amountVndExact: '250000', clientRequestId: 'req-test-2', unresolved: false })

  const afterDefiniteRejection = startPaymentAttempt(first, '300000', makeId)
  assert.equal(afterDefiniteRejection.clientRequestId, 'req-test-3')
})

const DUPLICATE = { status: 409, code: 'DUPLICATE_PAYMENT_REQUEST' }
const OVER_BALANCE = { status: 409, code: 'PAYMENT_EXCEEDS_BALANCE' }

test('failures are told apart by the real API codes: duplicate means recorded, over balance means not recorded', () => {
  assert.equal(isAlreadyRecorded(DUPLICATE), true)
  assert.equal(isAlreadyRecorded(OVER_BALANCE), false)
  assert.equal(isOverBalance(OVER_BALANCE), true)
  assert.equal(isOverBalance(DUPLICATE), false)
  for (const other of [null, undefined, new TypeError('Failed to fetch'), { status: 500, code: DUPLICATE.code },
    { status: 400, code: DUPLICATE.code }, { status: 409 }]) {
    assert.equal(isAlreadyRecorded(other), false)
    assert.equal(isOverBalance(other), false)
  }
})

test('the outcome is unknown only after a network error, a 5xx or a 409 the form does not recognise', () => {
  for (const known of [DUPLICATE, OVER_BALANCE, { status: 400, code: 'VALIDATION_ERROR' },
    { status: 401, code: 'UNAUTHENTICATED' }, { status: 403, code: 'FORBIDDEN' },
    { status: 404, code: 'RECEIVABLE_NOT_FOUND' }, { status: 422 }]) {
    assert.equal(isUnresolvedFailure(known), false, JSON.stringify(known))
  }
  for (const unknown of [{ status: 500 }, { status: 502 }, { status: 503 }, { status: 0 }, { status: 409 },
    { status: 409, code: 'SOMETHING_NEW' }, new TypeError('Failed to fetch'), undefined, { status: '400' }]) {
    assert.equal(isUnresolvedFailure(unknown), true, String(unknown?.status))
  }
})

test('after a failure the attempt is kept only while the outcome is unknown', () => {
  const attempt = { amountVndExact: '300000', clientRequestId: 'req-test-1', unresolved: false }
  assert.deepEqual(settleAttempt(attempt, new TypeError('Failed to fetch')), { ...attempt, unresolved: true })
  assert.deepEqual(settleAttempt(attempt, { status: 503 }), { ...attempt, unresolved: true })
  // Already recorded, not recorded, or rejected outright: the next confirmation starts a new attempt.
  for (const error of [DUPLICATE, OVER_BALANCE, { status: 403, code: 'FORBIDDEN' }]) {
    assert.equal(settleAttempt(attempt, error), null, JSON.stringify(error))
  }
  assert.equal(settleAttempt(null, new TypeError('Failed to fetch')), null)
})

test('a payment needs a method, cash or bank transfer', () => {
  for (const input of ['', undefined, null, 'CARD', 'cash']) {
    const result = validatePaymentMethod(input)
    assert.equal(result.ok, false, String(input))
    assert.equal(result.message, 'Chọn phương thức thanh toán.')
  }
  assert.deepEqual(validatePaymentMethod('CASH'), { ok: true, paymentMethod: 'CASH' })
  assert.deepEqual(validatePaymentMethod('TRANSFER'), { ok: true, paymentMethod: 'TRANSFER' })
  assert.equal(paymentMethodLabel('CASH'), 'Tiền mặt')
  assert.equal(paymentMethodLabel('TRANSFER'), 'Chuyển khoản')
  assert.equal(paymentMethodLabel('CARD'), '—')
})

test('an unknown send keeps its id after another receivable is paid', () => {
  let counter = 0
  const attempts = createPaymentAttempts(() => `req-test-${++counter}`)
  const a = { apartmentCode: 'A101', periodCode: '2026-10', feeCode: 'DEMO-AREA' }
  const b = { ...a, apartmentCode: 'A102' }

  const lost = attempts.start(a, '100000')
  attempts.finish(lost, new TypeError('Failed to fetch'))
  const other = attempts.start(b, '100000')
  assert.notEqual(other.clientRequestId, lost.clientRequestId)
  attempts.finish(other)
  const retry = attempts.start(a, '100000')
  assert.equal(retry.clientRequestId, lost.clientRequestId)

  // A different amount on the same receivable is a different payment and does not erase the unknown one.
  const partial = attempts.start(a, '50000')
  assert.notEqual(partial.clientRequestId, lost.clientRequestId)
  attempts.finish(partial, { status: 400 })
  assert.equal(attempts.start(a, '100000').clientRequestId, lost.clientRequestId)
})

test('a send that never finishes is remembered, a confirmed or refused one is not', () => {
  let counter = 0
  const attempts = createPaymentAttempts(() => `req-test-${++counter}`)
  const a = { apartmentCode: 'A101', periodCode: '2026-10', feeCode: 'DEMO-AREA' }

  const abandoned = attempts.start(a, '100000')
  assert.equal(attempts.start(a, '100000').clientRequestId, abandoned.clientRequestId)

  for (const error of [undefined, { status: 409, code: 'DUPLICATE_PAYMENT_REQUEST' }, { status: 403 }]) {
    const sent = attempts.start(a, '100000')
    attempts.finish(sent, error)
    assert.notEqual(attempts.start(a, '100000').clientRequestId, sent.clientRequestId, JSON.stringify(error))
  }
})

const RECEIVABLE = { apartmentCode: 'A101', periodCode: '2026-10', feeCode: 'DEMO-AREA' }
const counterIds = () => { let counter = 0; return () => `req-test-${++counter}` }

test('CX-10-01: an unknown send keeps its id through a 401 and a new login', () => {
  const attempts = createPaymentAttempts(counterIds())
  const lost = attempts.start(RECEIVABLE, '100000', 7)
  attempts.finish(lost, new TypeError('Failed to fetch'))
  const expired = attempts.start(RECEIVABLE, '100000', 7)
  attempts.finish(expired, { status: 401, code: 'UNAUTHENTICATED' })
  assert.equal(attempts.start(RECEIVABLE, '100000', 7).clientRequestId, lost.clientRequestId)
})

test('CX-6-01: another accountant on the same tab never reuses the unknown id', () => {
  const attempts = createPaymentAttempts(counterIds())
  const lost = attempts.start(RECEIVABLE, '100000', 7)
  attempts.finish(lost, new TypeError('Failed to fetch'))
  const other = attempts.start(RECEIVABLE, '100000', 8)
  assert.notEqual(other.clientRequestId, lost.clientRequestId)
  attempts.finish(other)
  assert.equal(attempts.start(RECEIVABLE, '100000', 7).clientRequestId, lost.clientRequestId)
})
