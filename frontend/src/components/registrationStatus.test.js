import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canEndRegistrationToday,
  endRegistrationToday,
  isRegistrationOpen,
  registrationStatusLabel,
  todayInVietnam,
} from './registrationStatus.js'

test('B-02: khai báo kết thúc đúng hôm nay chuyển sang Đã kết thúc và ẩn nút', () => {
  const endedToday = { startsOn: '2026-12-01', endsOn: '2026-12-19' }
  assert.equal(isRegistrationOpen(endedToday, '2026-12-19'), false)
  assert.equal(registrationStatusLabel(endedToday, '2026-12-19'), 'Đã kết thúc')
  assert.equal(canEndRegistrationToday(endedToday, '2026-12-19'), false)
})

test('B-02: khai báo chưa có ngày kết thúc hoặc kết thúc sau hôm nay vẫn mở và cho kết thúc hôm nay', () => {
  const ongoing = { startsOn: '2026-12-01', endsOn: null }
  const endsLater = { startsOn: '2026-12-01', endsOn: '2026-12-25' }
  const endedYesterday = { startsOn: '2026-12-01', endsOn: '2026-12-18' }
  const startsToday = { startsOn: '2026-12-19', endsOn: null }

  assert.equal(isRegistrationOpen(ongoing, '2026-12-19'), true)
  assert.equal(registrationStatusLabel(ongoing, '2026-12-19'), 'Đang hiệu lực')
  assert.equal(canEndRegistrationToday(ongoing, '2026-12-19'), true)

  assert.equal(isRegistrationOpen(endsLater, '2026-12-19'), true)
  assert.equal(registrationStatusLabel(endsLater, '2026-12-19'), 'Đang hiệu lực')
  assert.equal(canEndRegistrationToday(endsLater, '2026-12-19'), true)

  assert.equal(isRegistrationOpen(endedYesterday, '2026-12-19'), false)
  assert.equal(registrationStatusLabel(endedYesterday, '2026-12-19'), 'Đã kết thúc')
  assert.equal(canEndRegistrationToday(endedYesterday, '2026-12-19'), false)

  assert.equal(registrationStatusLabel(startsToday, '2026-12-19'), 'Đang hiệu lực')
  assert.equal(canEndRegistrationToday(startsToday, '2026-12-19'), true)
})

test('B-03: khai báo có ngày bắt đầu tương lai hiện Sắp hiệu lực và không có nút kết thúc hôm nay', () => {
  const upcomingOpen = { startsOn: '2026-12-20', endsOn: null }
  const upcomingBounded = { startsOn: '2026-12-20', endsOn: '2026-12-30' }

  assert.equal(registrationStatusLabel(upcomingOpen, '2026-12-19'), 'Sắp hiệu lực')
  assert.equal(canEndRegistrationToday(upcomingOpen, '2026-12-19'), false)

  assert.equal(registrationStatusLabel(upcomingBounded, '2026-12-19'), 'Sắp hiệu lực')
  assert.equal(canEndRegistrationToday(upcomingBounded, '2026-12-19'), false)
})

test('E-20: khai báo chưa bắt đầu đã bị kết thúc khi chuyển đi (endsOn === startsOn) hiện Đã kết thúc', () => {
  const closedUpcoming = { startsOn: '2027-01-10', endsOn: '2027-01-10' }
  assert.equal(isRegistrationOpen(closedUpcoming, '2026-12-20'), false)
  assert.equal(registrationStatusLabel(closedUpcoming, '2026-12-20'), 'Đã kết thúc')
  assert.equal(canEndRegistrationToday(closedUpcoming, '2026-12-20'), false)
})

test('E-21: nút Kết thúc hôm nay lấy ngày Việt Nam tại thời điểm bấm (không dùng ngày cũ qua nửa đêm)', async () => {
  let clock = new Date('2026-12-19T16:59:00Z') // 23:59 giờ VN ngày 19/12
  assert.equal(todayInVietnam(clock), '2026-12-19')

  const sent = []
  const api = { end: async (id, endedOn) => { sent.push([id, endedOn]); return { id, endsOn: endedOn } } }

  clock = new Date('2026-12-19T17:01:00Z') // 00:01 giờ VN ngày 20/12 (qua nửa đêm)
  await endRegistrationToday(api, 31, () => todayInVietnam(clock))
  assert.deepEqual(sent, [[31, '2026-12-20']])
})
