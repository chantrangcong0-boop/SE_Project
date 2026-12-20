import { paymentStatusLabels } from './payment/paymentBalance.js'

// Xuất PDF dùng hộp thoại in của trình duyệt ("Lưu dưới dạng PDF"), cùng cách với phiếu thu.
// Tiêu đề tài liệu quyết định tên file PDF mặc định nên dùng cùng quy ước với file CSV.
export const reportPdfName = (periodCode) => `bao-cao-${periodCode}`

export const reportPrintedAt = (date) => date.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })

export function reportFilterSummary({ apartmentCode = '', feeCode = '', status = '' }) {
  const parts = []
  if (apartmentCode.trim()) parts.push(`Căn hộ chứa "${apartmentCode.trim()}"`)
  if (feeCode.trim()) parts.push(`Loại phí ${feeCode.trim()}`)
  if (status) parts.push(`Trạng thái: ${paymentStatusLabels[status] ?? status}`)
  return parts.length ? parts.join(' · ') : 'Không lọc (tất cả khoản phải thu của kỳ)'
}
