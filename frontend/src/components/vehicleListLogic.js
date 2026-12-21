export function freshVehicleDate(value, displayedDay, freshDay) {
  return value === displayedDay ? freshDay : value
}

export function vehicleHeading(state) {
  if (state.loading || state.error) return 'Phương tiện'
  const active = state.rows.filter((row) => row.status === 'ACTIVE')
  return `Phương tiện (${active.length} đang gửi)`
}

export function vehicleDayRefreshDelay(now = Date.now()) {
  const dayMs = 24 * 60 * 60 * 1000
  const vietnamNow = now + 7 * 60 * 60 * 1000
  return dayMs - (vietnamNow % dayMs) + 100
}
