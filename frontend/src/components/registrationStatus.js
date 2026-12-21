// Quy tắc khoảng nửa mở [startsOn, endsOn) theo QĐ-V2-04, QĐ-V2-08 và TC-BM-04:
// - endsOn <= startsOn (khai báo bị hủy trước khi có hiệu lực): Đã hủy, chưa có hiệu lực
// - endsOn <= current: Đã kết thúc
// - startsOn > current: Sắp hiệu lực
// - startsOn <= current && (endsOn == null || endsOn > current): Đang hiệu lực
export function todayInVietnam(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(now)
}

export function isRegistrationCancelledBeforeStart(row) {
  return row.endsOn !== null && row.endsOn <= row.startsOn
}

export function isRegistrationOpen(row, current) {
  if (isRegistrationCancelledBeforeStart(row)) return false
  return row.endsOn === null || row.endsOn > current
}

export function registrationStatusLabel(row, current) {
  if (isRegistrationCancelledBeforeStart(row)) return 'Đã hủy, chưa có hiệu lực'
  if (!isRegistrationOpen(row, current)) return 'Đã kết thúc'
  if (row.startsOn > current) return 'Sắp hiệu lực'
  return 'Đang hiệu lực'
}

export function registrationPeriodLabel(row, formatDate) {
  if (isRegistrationCancelledBeforeStart(row)) {
    return `Dự kiến từ ${formatDate(row.startsOn)}`
  }
  return `${formatDate(row.startsOn)} → ${row.endsOn ? formatDate(row.endsOn) : 'chưa rõ'}`
}

export function canEndRegistrationToday(row, current) {
  return isRegistrationOpen(row, current) && row.startsOn <= current
}

// QĐ-V2-09: khai báo chưa tới ngày bắt đầu thì hủy, không kết thúc.
export function canCancelRegistration(row, current) {
  return isRegistrationOpen(row, current) && row.startsOn > current
}

// E-21 (CX-7-02): lấy ngày Việt Nam tại đúng thời điểm bấm nút, không dùng ngày cũ lúc mở trang.
export function endRegistrationToday(api, registrationId, getToday = todayInVietnam) {
  return api.end(registrationId, getToday())
}

function nameKey(fullName) {
  return String(fullName ?? '').trim().toLocaleLowerCase('vi-VN')
}

function birthDayLabel(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? value.split('-').reverse().join('/')
    : ''
}

// E-23 (CX-7-01): phân biệt hai cư dân trùng tên bằng ngày sinh, 4 số cuối CCCD và #id nếu vẫn trùng.
export function buildResidentLabels(residents) {
  const byName = new Map()
  for (const resident of residents) {
    const key = nameKey(resident.fullName)
    if (!byName.has(key)) byName.set(key, [])
    byName.get(key).push(resident)
  }

  const labels = new Map()
  for (const group of byName.values()) {
    if (group.length === 1) {
      labels.set(group[0].id, group[0].fullName)
      continue
    }
    const baseHints = group.map((resident) => {
      const parts = []
      const dob = birthDayLabel(resident.dateOfBirth)
      if (dob) parts.push(`Sinh ${dob}`)
      if (resident.idNumber) parts.push(`CCCD ••••${resident.idNumber.slice(-4)}`)
      return parts.join(' · ')
    })
    const hintCounts = new Map()
    for (const hint of baseHints) {
      hintCounts.set(hint, (hintCounts.get(hint) ?? 0) + 1)
    }
    group.forEach((resident, index) => {
      const hint = baseHints[index]
      const parts = hint ? [hint] : []
      if (!hint || hintCounts.get(hint) > 1) {
        parts.push(`#${resident.id}`)
      }
      labels.set(resident.id, `${resident.fullName} (${parts.join(' · ')})`)
    })
  }
  return labels
}
