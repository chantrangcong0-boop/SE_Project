const number = new Intl.NumberFormat('vi-VN')
const dateTime = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
})

export const amountLabel = (value) => number.format(typeof value === 'string' ? BigInt(value) : value)
export const money = (value) => amountLabel(value) + ' đ'
export const area = (value) => value == null ? '—' : number.format(value) + ' m²'
export const unit = (method) => method === 'per_m2' ? 'đ/m²' : 'đ/căn'
export const methodLabel = (method) => method === 'per_m2' ? 'Theo diện tích' : 'Cố định'
export const dateLabel = (value) => value ? value.split('-').reverse().join('/') : 'Không giới hạn'
export const issuedTime = (value) => dateTime.format(new Date(value))

export function errorMessage(error) {
  if (error?.code === 'ALREADY_ISSUED') return 'Khoản phải thu đã được phát hành. Hệ thống đang tải lại danh sách kỳ.'
  if (error?.code === 'PREVIEW_CHANGED') return 'Dữ liệu đã thay đổi. Hãy xem trước lại rồi xác nhận.'
  if (error?.status === 403) return 'Tài khoản này không có quyền thực hiện thao tác.'
  if (error?.status === 401) return 'Phiên đã hết hạn. Vui lòng đăng nhập lại.'
  if (error?.status && error.status < 500) return error.message
  return 'Không thể kết nối hoặc xử lý yêu cầu. Vui lòng thử lại.'
}
