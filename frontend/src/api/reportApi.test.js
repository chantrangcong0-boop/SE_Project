import assert from 'node:assert/strict'
import test from 'node:test'
import { parseBillingResponse } from './billingDto.js'
import { apartmentDebtRoute, periodReportRoute } from './reportApi.js'

const row = {
  receivableId: 11, periodId: 1, periodCode: '2026-10', feeTypeId: 1, feeCode: 'DEMO-AREA',
  apartmentId: 101, apartmentCode: 'A101', receivableAmountVndExact: '490000',
  paidVndExact: '300000', remainingVndExact: '190000', paymentStatus: 'PARTIALLY_PAID',
}
const totals = { amountVndExact: '490000', paidVndExact: '300000', remainingVndExact: '190000' }
const counts = { UNPAID: 0, PARTIALLY_PAID: 1, PAID: 0 }
const csvVersion = 'a'.repeat(64)
const report = { periodId: 1, periodCode: '2026-10', totals, counts, rows: [row], csvVersion }
const emptyFilters = { apartmentCode: '', feeCode: '', status: '' }

test('report and CSV send identical encoded filters and omit blank values', () => {
  const filters = { apartmentCode: ' A&10 ', feeCode: '   ', status: 'PARTIALLY_PAID' }
  assert.equal(periodReportRoute(1, emptyFilters), '/api/v1/reports/periods/1')
  const reportUrl = periodReportRoute(1, filters)
  const csvUrl = periodReportRoute(1, filters, csvVersion)
  assert.equal(reportUrl, '/api/v1/reports/periods/1?apartmentCode=A%2610&status=PARTIALLY_PAID')
  assert.equal(csvUrl, reportUrl.replace('?', '/export.csv?') + '&csvVersion=' + csvVersion)
  assert.equal(periodReportRoute(1, emptyFilters, csvVersion), '/api/v1/reports/periods/1/export.csv?csvVersion=' + csvVersion)
})

test('report validates exact money, scope and all three counts', () => {
  const path = periodReportRoute(1, emptyFilters)
  assert.equal(parseBillingResponse(path, report), report)
  for (const invalid of [
    { ...report, periodId: 2 },
    { ...report, csvVersion: null },
    { ...report, counts: { ...counts, PAID: 1 } },
    { ...report, totals: { ...totals, remainingVndExact: '190001' } },
    { ...report, rows: [{ ...row, periodId: 2 }] },
    { ...report, rows: [{ ...row, paidVndExact: 300000 }] },
  ]) {
    assert.throws(() => parseBillingResponse(path, invalid), { code: 'INVALID_RESPONSE' })
  }
})

test('apartment debt accepts empty and multi-period results and rejects rows for another apartment', () => {
  const path = apartmentDebtRoute(101)
  const apartment = { apartmentId: 101, apartmentCode: 'A101' }
  const empty = { ...apartment, rows: [],
    totals: { amountVndExact: '0', paidVndExact: '0', remainingVndExact: '0' } }
  assert.equal(parseBillingResponse(path, empty), empty)

  const later = { ...row, receivableId: 12, periodId: 2, periodCode: '2026-11', paymentStatus: 'PAID',
    paidVndExact: '490000', remainingVndExact: '0' }
  const debt = { ...apartment, rows: [row, later],
    totals: { amountVndExact: '980000', paidVndExact: '790000', remainingVndExact: '190000' } }
  assert.equal(parseBillingResponse(path, debt), debt)
  assert.throws(() => parseBillingResponse(path, { ...debt, rows: [row, { ...later, apartmentId: 102 }] }),
    { code: 'INVALID_RESPONSE' })
})
