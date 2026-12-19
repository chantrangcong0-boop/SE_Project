import assert from 'node:assert/strict'
import test from 'node:test'
import { canEndRegistrationToday, isRegistrationOpen } from './registrationStatus.js'

test('B-02: khai báo kết thúc đúng hôm nay chuyển sang Đã kết thúc và ẩn nút', () => {
  const endedToday = { startsOn: '2026-12-01', endsOn: '2026-12-19' }
  assert.equal(isRegistrationOpen(endedToday, '2026-12-19'), false)
  assert.equal(canEndRegistrationToday(endedToday, '2026-12-19'), false)
})

test('B-02: khai báo chưa có ngày kết thúc hoặc kết thúc sau hôm nay vẫn mở và cho kết thúc hôm nay', () => {
  const ongoing = { startsOn: '2026-12-01', endsOn: null }
  const endsLater = { startsOn: '2026-12-01', endsOn: '2026-12-25' }
  const endedYesterday = { startsOn: '2026-12-01', endsOn: '2026-12-18' }
  const startsTomorrow = { startsOn: '2026-12-20', endsOn: null }

  assert.equal(isRegistrationOpen(ongoing, '2026-12-19'), true)
  assert.equal(canEndRegistrationToday(ongoing, '2026-12-19'), true)

  assert.equal(isRegistrationOpen(endsLater, '2026-12-19'), true)
  assert.equal(canEndRegistrationToday(endsLater, '2026-12-19'), true)

  assert.equal(isRegistrationOpen(endedYesterday, '2026-12-19'), false)
  assert.equal(canEndRegistrationToday(endedYesterday, '2026-12-19'), false)

  assert.equal(canEndRegistrationToday(startsTomorrow, '2026-12-19'), false)
})
