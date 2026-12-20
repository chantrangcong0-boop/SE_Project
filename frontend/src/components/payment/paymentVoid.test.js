import test from 'node:test'
import assert from 'node:assert/strict'
import { isAlreadyVoided, isVoidOutcomeUnknown, validateVoidReason } from './paymentVoid.js'

test('voiding needs a reason that is not blank and fits the server column', () => {
  for (const input of ['', '   ', '\n\t', '\u00a0', '\u2007\u202f', '\ufeff \u3000', undefined, null]) assert.equal(validateVoidReason(input).code, 'EMPTY')
  assert.deepEqual(validateVoidReason('  Ghi nhầm căn  '), { ok: true, reason: 'Ghi nhầm căn' })
  assert.equal(validateVoidReason('a'.repeat(65535)).ok, true)
  assert.equal(validateVoidReason('a'.repeat(65536)).code, 'TOO_LONG')
  // The limit is in bytes: "ă" takes two.
  assert.equal(validateVoidReason('ă'.repeat(32768)).code, 'TOO_LONG')
})

test('tells an already voided payment apart from an unknown outcome', () => {
  const already = { status: 409, code: 'PAYMENT_ALREADY_VOIDED' }
  assert.equal(isAlreadyVoided(already), true)
  assert.equal(isVoidOutcomeUnknown(already), false)
  assert.equal(isAlreadyVoided({ status: 409, code: 'OTHER' }), false)
  for (const error of [new Error('network'), { status: 0 }, { status: 502 }, { status: 503 }]) {
    assert.equal(isVoidOutcomeUnknown(error), true)
  }
  for (const status of [400, 401, 403, 404]) assert.equal(isVoidOutcomeUnknown({ status }), false)
})
