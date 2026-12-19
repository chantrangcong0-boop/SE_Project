// Quy tắc khoảng nửa mở [startsOn, endsOn): endsOn <= current là đã kết thúc (khớp TC-BM-04 và API /end).
export function isRegistrationOpen(row, current) {
  return row.endsOn === null || row.endsOn > current
}

export function canEndRegistrationToday(row, current) {
  return isRegistrationOpen(row, current) && row.startsOn <= current
}
