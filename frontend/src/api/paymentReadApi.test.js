import test from 'node:test'
import assert from 'node:assert/strict'
import {
  parsePaymentHistory,
  parseReceipt,
  getPaymentHistory,
  getPaymentReceipt,
} from './paymentReadApi.js'

const first = {
  paymentId: 21,
  receivableId: 11,
  receiptCode: 'PT-DEMO-01',
  paymentAmountVndExact: '300000',
  paidAfterVndExact: '300000',
  remainingAfterVndExact: '190000',
  recordedAt: '2026-10-20T03:00:00Z',
  recordedBy: 2,
  recordedByUsername: 'demo_ketoan',
}

const second = {
  ...first,
  paymentId: 22,
  receiptCode: 'PT-DEMO-02',
  paymentAmountVndExact: '190000',
  paidAfterVndExact: '490000',
  remainingAfterVndExact: '0',
  recordedAt: '2026-10-20T03:10:00Z',
}

const receipt = {
  ...first,
  periodId: 1,
  periodCode: '2026-10',
  feeTypeId: 1,
  feeCode: 'DEMO-AREA',
  apartmentId: 101,
  apartmentCode: 'A101',
  receivableAmountVndExact: '490000',
  note: 'Thu lần 1',
}

test('Khoan chua thu co lich su rong', () => {
  assert.deepEqual(parsePaymentHistory([], 11), [])
})

test('Lich su hai giao dich dung thu tu', () => {
  assert.deepEqual(
    parsePaymentHistory([second, first], 11),
    [first, second]
  )
})

test('Cung thoi diem thi sap theo paymentId', () => {
  const later = { ...second, recordedAt: first.recordedAt }
  assert.deepEqual(
    parsePaymentHistory([later, first], 11),
    [first, later]
  )
})

test('Khong chap nhan giao dich cua khoan khac', () => {
  assert.throws(
    () => parsePaymentHistory([first], 12),
    { code: 'INVALID_RESPONSE' }
  )
})

test('Tien phai la chuoi so nguyen chinh xac', () => {
  assert.throws(
    () => parsePaymentHistory([
      { ...first, paymentAmountVndExact: 300000 },
    ], 11),
    { code: 'INVALID_RESPONSE' }
  )
})

test('Bien nhan cu giu so du tai lan thu', () => {
  const result = parseReceipt(receipt, 21)
  assert.equal(result.paidAfterVndExact, '300000')
  assert.equal(result.remainingAfterVndExact, '190000')
})

test('Tu choi bien nhan sai paymentId', () => {
  assert.throws(
    () => parseReceipt(receipt, 22),
    { code: 'INVALID_RESPONSE' }
  )
})

test('API lich su goi dung route', async () => {
  const result = await getPaymentHistory(11, {
    request: async path => {
      assert.equal(path, '/api/v1/receivables/11/payments')
      return [first, second]
    },
  })

  assert.equal(result.length, 2)
})

test('API bien nhan goi dung route', async () => {
  const result = await getPaymentReceipt(21, {
    request: async path => {
      assert.equal(path, '/api/v1/payments/21/receipt')
      return receipt
    },
  })

  assert.equal(result.paymentId, 21)
})

test('Loi API khong bi doi thanh lich su rong', async () => {
  await assert.rejects(
    getPaymentHistory(11, {
      request: async () => {
        throw new Error('Network error')
      },
    }),
    /Network error/
  )
})

test('ID khong hop le bi tu choi', async () => {
  await assert.rejects(
    getPaymentReceipt(0),
    { code: 'VALIDATION_ERROR' }
  )
})