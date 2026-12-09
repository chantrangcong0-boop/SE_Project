import test from 'node:test'
import assert from 'node:assert/strict'
import { receivablePaymentsRoute } from '../../api/billingApi.js'
import {
  canRecordPayment, indexBalances, paymentReceivable, paymentStatusLabels, paymentStatusText, paymentSuccessMessage,
} from './paymentBalance.js'

const balance = (paidVndExact, remainingVndExact, paymentStatus) => ({
  receivableId: 11, periodCode: '2026-10', feeCode: 'DEMO-AREA', apartmentCode: 'A101',
  receivableAmountVndExact: '490000', paidVndExact, remainingVndExact, paymentStatus, apartmentId: 101,
})

test('the payment route is the one in the write contract', () => {
  assert.equal(receivablePaymentsRoute(11), '/api/v1/receivables/11/payments')
})

test('only an accountant is offered Ghi thu, and only while something is owed', () => {
  const owing = balance('300000', '190000', 'PARTIALLY_PAID')
  const settled = balance('490000', '0', 'PAID')
  assert.equal(canRecordPayment('ACCOUNTANT', owing), true)
  assert.equal(canRecordPayment('ACCOUNTANT', balance('0', '490000', 'UNPAID')), true)
  assert.equal(canRecordPayment('ACCOUNTANT', settled), false)
  assert.equal(canRecordPayment('BQL', owing), false)
  assert.equal(canRecordPayment(undefined, owing), false)
  assert.equal(canRecordPayment('ACCOUNTANT', undefined), false)
  // Digits beyond what a Number can hold still compare exactly.
  assert.equal(canRecordPayment('ACCOUNTANT', balance('0', '9007199254740993', 'UNPAID')), true)
})

test('balances are looked up by receivable id and a missing list is empty', () => {
  const rows = [balance('0', '490000', 'UNPAID'), { ...balance('0', '1', 'UNPAID'), receivableId: 12 }]
  const index = indexBalances(rows)
  assert.equal(index.get(11), rows[0])
  assert.equal(index.get(12), rows[1])
  assert.equal(index.get(13), undefined)
  assert.equal(indexBalances(null).size, 0)
})

test('the form receives exactly the fields it shows', () => {
  assert.deepEqual(paymentReceivable(balance('300000', '190000', 'PARTIALLY_PAID')), {
    apartmentCode: 'A101', periodCode: '2026-10', feeCode: 'DEMO-AREA',
    receivableAmountVndExact: '490000', paidVndExact: '300000', remainingVndExact: '190000',
  })
})

test('status text follows the balance, and says so when there is none', () => {
  assert.equal(paymentStatusText(balance('0', '490000', 'UNPAID'), false), 'Chưa thanh toán')
  assert.equal(paymentStatusText(balance('300000', '190000', 'PARTIALLY_PAID'), false), 'Thanh toán một phần')
  assert.equal(paymentStatusText(balance('490000', '0', 'PAID'), false), 'Đã thanh toán đủ')
  assert.equal(paymentStatusText(undefined, true), 'Đang tải…')
  // Not "Chưa thanh toán": without balances the screen cannot tell an unpaid receivable from a paid one.
  assert.equal(paymentStatusText(undefined, false), 'Chưa rõ')
  assert.deepEqual(Object.keys(paymentStatusLabels), ['UNPAID', 'PARTIALLY_PAID', 'PAID'])
})

test('the success message shows the server numbers and the receipt code', () => {
  const message = paymentSuccessMessage({
    paymentId: 1, receiptCode: 'PT-DEMO-01', paymentAmountVndExact: '300000', remainingVndExact: '190000',
  }, balance('0', '490000', 'UNPAID'))
  assert.equal(message, 'Đã ghi thu 300.000 đ cho A101 · DEMO-AREA. Còn nợ 190.000 đ. Mã biên nhận PT-DEMO-01.')
})
