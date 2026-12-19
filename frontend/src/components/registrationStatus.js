// Quy tắc khoảng nửa mở [startsOn, endsOn) theo QĐ-V2-04 và TC-BM-04:
// - endsOn <= current: Đã kết thúc
// - startsOn > current: Sắp hiệu lực
// - startsOn <= current && (endsOn == null || endsOn > current): Đang hiệu lực
export function isRegistrationOpen(row, current) {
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
