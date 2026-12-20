import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// A-04. Run from the repo root after an API-mode build. All requests are intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://donations.invalid'
const campaigns = '/api/v1/donations/campaigns'
const campaign = { id: 5, code: 'QUY', name: 'Quỹ', description: null, startsOn: '2026-12-01',
  endsOn: null, status: 'OPEN', donationCount: 1, apartmentCount: 1, totalVndExact: '500000' }
const donation = { id: 9, campaignId: 5, apartmentId: 101, apartmentCode: 'A101', amountVndExact: '500000',
  paymentMethod: 'CASH', contributorName: null, note: null, recordedAt: '2026-12-12T01:00:00Z' }

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(5000)
  let apartmentReads = 0
  let donationReads = 0
  let finishRetry
  const retry = new Promise((resolve) => { finishRetry = resolve })
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    const path = url.pathname
    if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
    if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
    if (path === '/api/v1/auth/login') return route.fulfill({ json: {
      accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800,
      user: { id: 1, username: 'demo', role: 'ACCOUNTANT' },
    } })
    if (path === campaigns) return route.fulfill({ json: [campaign] })
    if (path === `${campaigns}/5/donations`) {
      donationReads++
      return route.fulfill({ json: [donation] })
    }
    if (path === '/api/v1/apartments') {
      if (++apartmentReads === 1) return route.fulfill({ status: 503, json: { code: 'UNAVAILABLE' } })
      await retry
      return route.fulfill({ json: [{ id: 101, code: 'A101' }] })
    }
    return route.abort()
  })

  await page.goto(origin + '/?view=donations')
  await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
  await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.getByRole('button', { name: 'Xem chi tiết' }).click()
  const detail = page.getByRole('region', { name: 'QUY · Quỹ' })
  const form = detail.getByRole('form', { name: 'Ghi nhận đóng góp' })
  const alert = detail.getByRole('alert').filter({ hasText: /danh sách căn hộ/i })
  await detail.getByRole('rowheader', { name: 'A101' }).waitFor()
  await alert.waitFor()
  assert.equal(await form.count(), 0)
  await alert.getByRole('button', { name: 'Thử lại' }).click()
  await detail.getByRole('status').filter({ hasText: /Đang tải danh sách căn hộ/i }).waitFor()
  assert.equal(await form.count(), 0)
  finishRetry()
  await form.getByRole('button', { name: 'Ghi nhận', exact: true }).waitFor()
  assert.equal(await form.getByLabel('Căn hộ').inputValue(), '101')
  assert.equal(await alert.count(), 0)
  assert.equal(apartmentReads, 2)
  assert.equal(donationReads, 1)
  console.log('PASS A-04 | Báo lỗi tải căn hộ, thử lại và hiện biểu mẫu mà không tải lại các khoản đóng góp.')
} finally {
  await browser.close()
}
