import assert from 'node:assert/strict'
import test from 'node:test'
import { reportFilterSummary, reportPdfName, reportPrintedAt } from './reportPrint.js'

test('ngày lập theo giờ Việt Nam ngay cả khi UTC còn ở năm trước', () => {
  assert.equal(reportPrintedAt(new Date('2026-12-31T17:05:06Z')), '00:05:06 1/1/2027')
})

test('PDF dùng cùng tên gốc với file CSV', () => {
  assert.equal(reportPdfName('2026-10'), 'bao-cao-2026-10')
})

test('tóm tắt bộ lọc cho bản in', () => {
  assert.equal(reportFilterSummary({ apartmentCode: '', feeCode: '', status: '' }),
    'Không lọc (tất cả khoản phải thu của kỳ)')
  assert.equal(
    reportFilterSummary({ apartmentCode: ' A10 ', feeCode: 'DEMO-AREA', status: 'PARTIALLY_PAID' }),
    'Căn hộ chứa "A10" · Loại phí DEMO-AREA · Trạng thái: Thanh toán một phần')
})
