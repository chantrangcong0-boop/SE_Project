const validationMessages = new Map([
  ['code', 'Vui lòng kiểm tra mã căn hộ (tối đa 32 ký tự).'],
  ['apartmentId', 'Vui lòng kiểm tra ID căn hộ.'],
  ['residentId', 'Vui lòng kiểm tra ID cư dân.'],
  ['fullName', 'Họ tên cư dân phải có từ 1 đến 120 ký tự.'],
  ['phone', 'Số điện thoại gồm 8 đến 15 chữ số, tối đa 20 ký tự kể cả dấu cách, dấu chấm hoặc gạch.'],
  ['gender', 'Vui lòng kiểm tra giới tính đã chọn.'],
  ['dateOfBirth', 'Ngày sinh phải từ năm 1900 đến hôm nay.'],
  ['idNumber', 'Số CCCD gồm đúng 12 chữ số.'],
  ['relationship', 'Quan hệ với chủ hộ tối đa 40 ký tự.'],
  ['isHead', 'Vui lòng kiểm tra lựa chọn chủ hộ.'],
  ['movedInOn', 'Vui lòng kiểm tra ngày chuyển đến. Ngày này không được sau hôm nay, trước ngày sinh hoặc sau ngày bắt đầu khai báo tạm trú/tạm vắng đã có.'],
  ['version', 'Biểu mẫu thiếu phiên bản dữ liệu. Vui lòng tải lại trang rồi thử lại.'],
  ['movedOutOn', 'Vui lòng kiểm tra ngày chuyển đi. Ngày chuyển đi không được trước ngày chuyển đến.'],
])

export function errorPresentation(error, { login = false } = {}) {
  // QĐ-V2-07: shared by every form that saves with a version (apartments, residents, fees, periods).
  if (error?.code === 'STALE_DATA') {
    return { title: 'Dữ liệu đã thay đổi', message: 'Dữ liệu đã được người khác thay đổi. Vui lòng tải lại trước khi lưu.', retry: false, stale: true }
  }
  if (error?.code === 'DUPLICATE_APARTMENT_CODE') {
    return { title: 'Trùng mã căn hộ', message: 'Mã căn hộ đã tồn tại. Vui lòng nhập mã khác.', retry: false }
  }
  if (error?.code === 'APARTMENT_HAS_RESIDENTS') {
    return { title: 'Căn hộ đang có cư dân', message: 'Chỉ có thể xóa căn hộ chưa có cư dân.', retry: false }
  }
  if (error?.code === 'APARTMENT_HAS_VEHICLES') {
    return { title: 'Căn hộ đã có phương tiện', message: 'Không thể xóa căn hộ đã đăng ký phương tiện.', retry: false }
  }
  if (error?.code === 'APARTMENT_HAS_DONATIONS') {
    return { title: 'Căn hộ đã có khoản đóng góp', message: 'Không thể xóa căn hộ đã ghi nhận khoản đóng góp.', retry: false }
  }
  if (error?.code === 'APARTMENT_HAS_RESIDENT_HISTORY') {
    return { title: 'Căn hộ đã có lịch sử nhân khẩu', message: 'Không thể xóa căn hộ đã có lịch sử biến động nhân khẩu.', retry: false }
  }
  if (error?.code === 'APARTMENT_IN_USE') {
    return { title: 'Căn hộ đang được sử dụng', message: 'Không thể xóa căn hộ đang được dữ liệu khác tham chiếu.', retry: false }
  }
  if (error?.code === 'APARTMENT_HAS_BILLING_TARGETS') {
    return { title: 'Căn hộ đã gắn với kỳ thu', message: 'Không thể xóa căn hộ đang nằm trong phạm vi tính phí của một kỳ thu.', retry: false }
  }
  if (error?.status === 400 && error.field === 'areaM2') {
    return { title: 'Diện tích chưa hợp lệ', message: 'Nhập diện tích từ 0,01 đến 999999,99 m², tối đa 2 chữ số thập phân.', retry: false }
  }
  if (error?.code === 'INVALID_RESPONSE') {
    return { title: 'Dữ liệu phản hồi không hợp lệ', message: 'Chưa thể hiển thị dữ liệu từ máy chủ. Vui lòng thử lại hoặc liên hệ nhóm hỗ trợ.', retry: true }
  }
  switch (error?.status) {
    case 400:
      return {
        title: 'Thông tin chưa hợp lệ',
        message: login
          ? 'Vui lòng kiểm tra tài khoản và mật khẩu đã nhập.'
          : validationMessages.get(error.field) ?? 'Vui lòng kiểm tra lại thông tin đã nhập.',
        retry: false,
      }
    case 401:
      return { title: login ? 'Đăng nhập không thành công' : 'Phiên đăng nhập không hợp lệ', message: login ? 'Tài khoản hoặc mật khẩu không đúng.' : 'Vui lòng đăng nhập lại để tiếp tục.', retry: false }
    case 403:
      return { title: 'Không đủ quyền truy cập', message: 'Tài khoản của bạn không được phép thực hiện thao tác này. Vui lòng liên hệ Ban quản lý.', retry: false }
    case 404:
      return { title: 'Không tìm thấy tài nguyên', message: 'Máy chủ không tìm thấy tài nguyên được yêu cầu.', retry: false }
    case 409:
      return { title: 'Thao tác bị từ chối', message: 'Dữ liệu hiện tại không cho phép thực hiện thao tác này.', retry: false }
    case 429:
      return { title: 'Quá nhiều yêu cầu', message: 'Vui lòng đợi một phút rồi thử lại.', retry: false }
    default:
      if (error?.status >= 500) return { title: 'Dịch vụ tạm thời gián đoạn', message: 'Máy chủ chưa thể xử lý yêu cầu. Vui lòng thử lại sau.', retry: true }
      return { title: 'Không thể tải dữ liệu', message: 'Không thể kết nối với dịch vụ. Vui lòng kiểm tra kết nối và thử lại.', retry: true }
  }
}
