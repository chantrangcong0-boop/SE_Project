// Quy tắc khoảng nửa mở [startsOn, endsOn) theo QĐ-V2-04 và TC-BM-04:
// - endsOn <= startsOn (khai báo tương lai đã bị đóng khi chuyển đi) hoặc endsOn <= current: Đã kết thúc
// - startsOn > current: Sắp hiệu lực
// - startsOn <= current && (endsOn == null || endsOn > current): Đang hiệu lực
export function todayInVietnam(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now)
}

export function isRegistrationOpen(row, current) {
  if (row.endsOn !== null && row.endsOn <= row.startsOn) return false
  return row.endsOn === null || row.endsOn > current
}

export function registrationStatusLabel(row, current) {
  if (!isRegistrationOpen(row, current)) return 'Đã kết thúc'
  if (row.startsOn > current) return 'Sắp hiệu lực'
  return 'Đang hiệu lực'
}

export function canEndRegistrationToday(row, current) {
  return isRegistrationOpen(row, current) && row.startsOn <= current
}

// E-21 (CX-7-02): lấy ngày Việt Nam tại đúng thời điểm bấm nút, không dùng ngày cũ lúc mở trang.
export function endRegistrationToday(api, registrationId, getToday = todayInVietnam) {
  return api.end(registrationId, getToday())
}
