import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// F-03 (CX-1-03, CX-22-01, QĐ-V2-08): verify cancelled-before-start display and same-day error.
// Run from the repo root after an API-mode build. Every API request is intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://f03-registrations.invalid'

const apartment = { id: 101, code: 'A101', areaM2: 70, version: 0 }
const residents = [
  {
    id: 1001,
    apartmentId: 101,
    fullName: 'Nguyễn Văn A',
    phone: null,
    isHead: true,
    status: 'ACTIVE',
    movedOutOn: null,
    gender: null,
    dateOfBirth: null,
    idNumber: null,
    relationship: null,
    movedInOn: '2026-12-01',
    version: 0,
  },
  {
    id: 1002,
    apartmentId: 101,
    fullName: 'Trần Thị B',
    phone: null,
    isHead: false,
    status: 'MOVED_OUT',
    movedOutOn: '2026-12-14',
    gender: null,
    dateOfBirth: null,
    idNumber: null,
    relationship: null,
    movedInOn: '2026-12-01',
    version: 1,
  },
]

const registrations = [
  {
    id: 31,
    residentId: 1002,
    residentName: 'Trần Thị B',
    apartmentId: 101,
    kind: 'TEMP_ABSENCE',
    startsOn: '2026-12-28',
    endsOn: '2026-12-28',
    address: 'Đà Nẵng',
    reason: 'Công tác',
    createdAt: '2026-12-10T01:00:00Z',
  },
]

const events = [
  {
    id: 41,
    residentId: 1002,
    residentName: 'Trần Thị B',
    eventType: 'REGISTRATION_ENDED',
    occurredOn: '2026-12-14',
    detail: 'Hủy tạm vắng dự kiến từ 28/12/2026',
    recordedAt: '2026-12-14T02:00:00Z',
  },
]

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
try {
  const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } })
  page.setDefaultTimeout(5000)

  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin !== origin) return route.abort()
    const path = url.pathname
    if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
    if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
    if (path === '/api/v1/auth/login') {
      return route.fulfill({
        json: {
          accessToken: randomBytes(32).toString('base64url'),
          tokenType: 'Bearer',
          expiresIn: 1800,
          user: { id: 1, username: 'demo_bql', role: 'BQL' },
        },
      })
    }
    if (path === '/api/v1/apartments' && request.method() === 'GET') return route.fulfill({ json: [apartment] })
    if (path === '/api/v1/apartments/101' && request.method() === 'GET') return route.fulfill({ json: apartment })
    if (path === '/api/v1/apartments/101/residents' && request.method() === 'GET') return route.fulfill({ json: residents })
    if (path === '/api/v1/apartments/101/registrations' && request.method() === 'GET') return route.fulfill({ json: registrations })
    if (path === '/api/v1/apartments/101/resident-events' && request.method() === 'GET') return route.fulfill({ json: events })
    if (path === '/api/v1/apartments/101/vehicles') return route.fulfill({ json: [] })
    if (path === '/api/v1/apartments/101/receivables') return route.fulfill({ json: [] })
    if (path === '/api/v1/residents/1001/registrations' && request.method() === 'POST') {
      const body = request.postDataJSON()
      if (body.endsOn && body.endsOn <= body.startsOn) {
        return route.fulfill({
          status: 400,
          json: {
            code: 'VALIDATION_ERROR',
            field: 'endsOn',
            message: 'Ngày kết thúc phải sau ngày bắt đầu. Nếu chỉ một ngày, hãy chọn ngày hôm sau.',
          },
        })
      }
      const created = {
        id: 32,
        residentId: 1001,
        residentName: 'Nguyễn Văn A',
        apartmentId: 101,
        kind: body.kind,
        startsOn: body.startsOn,
        endsOn: body.endsOn,
        address: body.address,
        reason: body.reason,
        createdAt: '2026-12-21T01:00:00Z',
      }
      registrations.push(created)
      return route.fulfill({ status: 201, json: created })
    }
    return route.abort()
  })

  await page.goto(origin + '/')
  await page.getByLabel('Tài khoản', { exact: true }).fill('demo_bql')
  await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.getByRole('button', { name: 'Xem chi tiết căn hộ A101', exact: true }).click()

  // Ca 1 (CX-1-03): khai báo bị hủy trước ngày bắt đầu hiện đúng thời gian, nhãn và lịch sử.
  const regCard = page.locator('section[aria-labelledby="registrations-title"]')
  const cancelledRow = regCard.locator('tbody tr').first()
  await cancelledRow.waitFor()
  const periodText = await cancelledRow.locator('td[data-label="Thời gian"]').innerText()
  const statusText = await cancelledRow.locator('td[data-label="Trạng thái"]').innerText()
  assert.equal(periodText.trim(), 'Dự kiến từ 28/12/2026')
  assert.equal(statusText.trim(), 'Đã hủy, chưa có hiệu lực')
  assert.equal(await cancelledRow.getByRole('button', { name: 'Kết thúc hôm nay' }).count(), 0)

  const historyCard = page.locator('section[aria-labelledby="history-title"]')
  await historyCard.getByText('Hủy tạm vắng dự kiến từ 28/12/2026').waitFor()

  // Ca 2 (CX-22-01 · QĐ-V2-08): tạo khai báo cùng ngày báo lỗi tại ô "Đến ngày".
  await regCard.getByRole('button', { name: 'Khai báo mới', exact: true }).click()
  const form = regCard.locator('form.billing-form')
  await form.getByLabel('Từ ngày', { exact: true }).fill('2026-12-10')
  await form.getByLabel('Đến ngày (bỏ trống nếu chưa rõ)', { exact: true }).fill('2026-12-10')
  await form.getByLabel('Lý do', { exact: true }).fill('Công tác trong ngày')
  await form.getByRole('button', { name: 'Lưu khai báo', exact: true }).click()

  const endsInput = form.getByLabel('Đến ngày (bỏ trống nếu chưa rõ)', { exact: true })
  await form.locator('.field-error').getByText(
    'Ngày kết thúc phải sau ngày bắt đầu. Nếu chỉ một ngày, hãy chọn ngày hôm sau.',
    { exact: true },
  ).waitFor()
  assert.equal(await endsInput.getAttribute('aria-invalid'), 'true')

  // Chọn ngày hôm sau (10/12 -> 11/12) thì lưu thành công.
  await endsInput.fill('2026-12-11')
  await form.getByRole('button', { name: 'Lưu khai báo', exact: true }).click()
  await regCard.getByText('10/12/2026 → 11/12/2026').waitFor()

  console.log('PASS F-03 | Khai báo hủy sớm hiện "Dự kiến từ …" + "Đã hủy, chưa có hiệu lực"; khai báo cùng ngày báo lỗi tại "Đến ngày".')
} finally {
  await browser.close()
}
