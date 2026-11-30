import test from 'node:test'
import assert from 'node:assert/strict'
import { parseBillingResponse } from './billingDto.js'
import { money, issuedTime } from '../components/billingPresentation.js'
import { errorPresentation } from './errorPresentation.js'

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

test('a billing target conflict produces a domain message instead of a network retry', () => {
  const error = errorPresentation({ status: 409, code: 'APARTMENT_HAS_BILLING_TARGETS' })
  assert.match(error.message, /phạm vi tính phí/)
  assert.equal(error.retry, false)
})
