import test from 'node:test'
import assert from 'node:assert/strict'
import { isUnresolvedFailure, newPaymentRequestId, startPaymentAttempt, validatePaymentAmount } from './paymentAmount.js'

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
  for (const input of ['1.5', '1,5', '190.000', '190,000', 'abc', '19 000', '1e5', '+5', '１２']) {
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

test('only a definite 4xx rejection other than 409 proves the payment was not recorded', () => {
  for (const status of [400, 401, 403, 404, 422]) assert.equal(isUnresolvedFailure({ status }), false, String(status))
  for (const status of [409, 500, 502, 503, 0]) assert.equal(isUnresolvedFailure({ status }), true, String(status))
  assert.equal(isUnresolvedFailure(new TypeError('Failed to fetch')), true)
  assert.equal(isUnresolvedFailure(undefined), true)
  assert.equal(isUnresolvedFailure({ status: '400' }), true)
})
