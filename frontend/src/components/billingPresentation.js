const number = new Intl.NumberFormat('vi-VN')
const dateTime = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
})

export function amountLabel(value) {
  if (typeof value === 'string' && /^\d{1,30}$/.test(value)) return number.format(BigInt(value))
  return typeof value === 'bigint' || Number.isFinite(value) ? number.format(value) : '—'
}
export const money = (value) => {
  const label = amountLabel(value)
  return label === '—' ? label : label + ' đ'
}
export const totalReceivables = (rows) => rows.reduce((sum, { amountVndExact }) => sum + BigInt(amountVndExact), 0n)
export const hasIssuableItems = (preview) => preview?.items.length > 0 && preview.issues.length === 0
export const area = (value) => value == null ? '—' : number.format(value) + ' m²'
// HT3.12: các cách tính theo số lượng (chỉ số điện nước, số xe đang gửi).
const units = { fixed: 'đ/căn', per_m2: 'đ/m²', per_unit: 'đ/đơn vị', per_motor: 'đ/xe máy', per_car: 'đ/ô tô' }
const methods = {
  fixed: 'Cố định', per_m2: 'Theo diện tích', per_unit: 'Theo chỉ số', per_motor: 'Theo số xe máy',
  per_car: 'Theo số ô tô',
}
export const methodOptions = Object.entries(methods).map(([value, label]) => ({ value, label: `${label} · ${units[value]}` }))
export const unit = (method) => units[method] ?? 'đ/căn'
export const methodLabel = (method) => methods[method] ?? 'Cố định'
export const perUnit = (method) => '/' + unit(method).slice(2)
export const usesQuantity = (method) => ['per_unit', 'per_motor', 'per_car'].includes(method)
export const quantityLabel = (value) => value == null ? '—' : number.format(value)
export const dateLabel = (value) => value == null ? 'Không giới hạn'
  : typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split('-').reverse().join('/') : '—'
export const issuedTime = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value))
  ? dateTime.format(new Date(value)) : '—'
const vietnamDateTime = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
})
export const vietnamTime = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value))
  ? vietnamDateTime.format(new Date(value)) : '—'

export function errorMessage(error) {
  if (error?.code === 'INVALID_RESPONSE') return 'Máy chủ trả dữ liệu không hợp lệ. Vui lòng tải lại hoặc liên hệ hỗ trợ.'
  if (error?.code === 'ALREADY_ISSUED') return 'Khoản phải thu đã được phát hành. Hệ thống đang tải lại danh sách kỳ.'
  if (error?.code === 'STALE_DATA') return 'Dữ liệu đã được người khác thay đổi. Vui lòng tải lại trước khi lưu.'
  if (error?.code === 'PREVIEW_CHANGED') return 'Dữ liệu đã thay đổi. Hãy xem trước lại rồi xác nhận.'
  if (error?.status === 403) return 'Tài khoản này không có quyền thực hiện thao tác.'
  if (error?.status === 401) return 'Phiên đã hết hạn. Vui lòng đăng nhập lại.'
  if (error?.status && error.status < 500) return error.message
  return 'Không thể kết nối hoặc xử lý yêu cầu. Vui lòng thử lại.'
}
