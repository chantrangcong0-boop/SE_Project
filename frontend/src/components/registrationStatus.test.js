import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildResidentLabels,
  canCancelRegistration,
  canEndRegistrationToday,
  endRegistrationToday,
  isRegistrationCancelledBeforeStart,
  isRegistrationOpen,
  registrationPeriodLabel,
  registrationStatusLabel,
  todayInVietnam,
} from './registrationStatus.js'
import { dateLabel } from './billingPresentation.js'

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

test('F-03 / QĐ-V2-08: khai báo bị hủy trước ngày bắt đầu (endsOn <= startsOn) hiện Đã hủy, chưa có hiệu lực và Dự kiến từ ...', () => {
  const cancelledUpcoming = { startsOn: '2026-12-28', endsOn: '2026-12-28' }
  assert.equal(isRegistrationCancelledBeforeStart(cancelledUpcoming), true)
  assert.equal(isRegistrationOpen(cancelledUpcoming, '2026-12-14'), false)
  assert.equal(registrationStatusLabel(cancelledUpcoming, '2026-12-14'), 'Đã hủy, chưa có hiệu lực')
  assert.equal(registrationPeriodLabel(cancelledUpcoming, dateLabel), 'Dự kiến từ 28/12/2026')
  assert.equal(canEndRegistrationToday(cancelledUpcoming, '2026-12-14'), false)

  assert.equal(registrationPeriodLabel({ startsOn: '2026-12-06', endsOn: '2026-12-13' }, dateLabel), '06/12/2026 → 13/12/2026')
  assert.equal(registrationPeriodLabel({ startsOn: '2026-12-28', endsOn: null }, dateLabel), '28/12/2026 → chưa rõ')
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

test('E-23: hai cư dân trùng tên được phân biệt bằng ngày sinh, 4 số cuối CCCD hoặc #id', () => {
  const labels = buildResidentLabels([
    { id: 1001, fullName: 'Nguyễn Văn A', dateOfBirth: '1990-05-20', idNumber: '1234' },
    { id: 1002, fullName: 'Nguyễn Văn A', dateOfBirth: '1995-08-10', idNumber: null },
    { id: 1003, fullName: 'Trần Thị B', dateOfBirth: '1992-01-01', idNumber: '9999' },
  ])
  assert.equal(labels.get(1001), 'Nguyễn Văn A (Sinh 20/05/1990 · CCCD ••••1234)')
  assert.equal(labels.get(1002), 'Nguyễn Văn A (Sinh 10/08/1995)')
  assert.equal(labels.get(1003), 'Trần Thị B')

  const sameProfile = buildResidentLabels([
    { id: 2001, fullName: 'Lê Văn C', dateOfBirth: null, idNumber: null },
    { id: 2002, fullName: 'Lê Văn C', dateOfBirth: null, idNumber: null },
    { id: 2003, fullName: 'Phạm Thị D', dateOfBirth: '2000-01-01', idNumber: null },
    { id: 2004, fullName: 'Phạm Thị D', dateOfBirth: '2000-01-01', idNumber: null },
  ])
  assert.equal(sameProfile.get(2001), 'Lê Văn C (#2001)')
  assert.equal(sameProfile.get(2002), 'Lê Văn C (#2002)')
  assert.equal(sameProfile.get(2003), 'Phạm Thị D (Sinh 01/01/2000 · #2003)')
  assert.equal(sameProfile.get(2004), 'Phạm Thị D (Sinh 01/01/2000 · #2004)')
})

test('QĐ-V2-09: chỉ hủy được khai báo chưa tới ngày bắt đầu và chưa bị hủy', () => {
  const upcoming = { startsOn: '2026-12-31', endsOn: '2027-01-10' }
  assert.equal(canCancelRegistration(upcoming, '2026-12-21'), true)
  assert.equal(canCancelRegistration({ ...upcoming, endsOn: null }, '2026-12-21'), true)
  assert.equal(canCancelRegistration({ ...upcoming, endsOn: upcoming.startsOn }, '2026-12-21'), false)
  assert.equal(canCancelRegistration(upcoming, '2026-12-31'), false)
})
