import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// E-05 · QĐ-V2-07 (CX-11-01, CX-5-01, CX-12-01). Run from the repo root after an API-mode build.
// All requests are intercepted: the first save of each form answers 409 STALE_DATA as if another tab saved first.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://stale.invalid'
const staleMessage = 'Dữ liệu đã được người khác thay đổi. Vui lòng tải lại trước khi lưu.'
const stale = { status: 409, json: { code: 'STALE_DATA', message: staleMessage } }
const evidence = process.env.ANCU_E05_EVIDENCE
const capture = (page, name) => evidence && page.screenshot({ path: join(evidence, name), animations: 'disabled' })

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
try {
  const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } })
  page.setDefaultTimeout(5000)
  const apartment = { id: 101, code: 'A101', areaM2: 70, version: 0 }
  const fee = { id: 1, code: 'DEMO-AREA', name: 'Phí quản lý', calculationMethod: 'per_m2', active: true, version: 0 }
  const rate = { id: 1, feeTypeId: 1, unitPriceVnd: 7000, effectiveFrom: '2026-01-01', effectiveTo: null }
  const writes = []
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin !== origin) return route.abort()
    const path = url.pathname
    const method = request.method()
    if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
    if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
    if (path === '/api/v1/auth/login') return route.fulfill({ json: {
      accessToken: 'demo-token-demo-token-demo-token-demo-token', tokenType: 'Bearer', expiresIn: 1800,
      user: { id: 1, username: 'demo', role: 'BQL' },
    } })
    if (method !== 'GET') writes.push({ method, path, body: request.postDataJSON() })
    if (path === '/api/v1/apartments') return route.fulfill({ json: [apartment] })
    if (path === '/api/v1/apartments/101/residents') return route.fulfill({ json: [] })
    if (path === '/api/v1/apartments/101' && method === 'GET') return route.fulfill({ json: apartment })
    if (path === '/api/v1/apartments/101' && method === 'PATCH') {
      const { areaM2, version } = request.postDataJSON()
      if (version !== apartment.version) return route.fulfill(stale)
      Object.assign(apartment, { areaM2, version: version + 1 })
      return route.fulfill({ json: apartment })
    }
    if (path === '/api/v1/billing/fees') return route.fulfill({ json: [fee] })
    if (path === '/api/v1/billing/fees/1/rates' && method === 'GET') return route.fulfill({ json: [rate] })
    if (/^\/api\/v1\/billing\/fees\/1\/rates(?:\/1)?$/.test(path)) {
      const body = request.postDataJSON()
      if (body.version !== fee.version) return route.fulfill(stale)
      fee.version += 1
      const saved = { ...rate, id: method === 'POST' ? 2 : 1, ...body, feeVersion: fee.version }
      delete saved.version
      return route.fulfill({ status: method === 'POST' ? 201 : 200, json: saved })
    }
    return route.abort()
  })

  await page.goto(origin + '/?view=apartments&apartmentId=101')
  await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('test-only-password')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()

  // CX-11-01: the form opened at version 0, then another tab saved 82.75 m² (version 1).
  await page.getByRole('button', { name: 'Sửa diện tích' }).click()
  const area = page.getByLabel('Diện tích (m²)')
  await area.fill('75')
  Object.assign(apartment, { areaM2: 82.75, version: 1 })
  await page.getByRole('button', { name: 'Lưu căn hộ' }).click()
  await page.getByText(staleMessage).waitFor()
  assert.deepEqual(writes.at(-1).body, { areaM2: 75, version: 0 })
  assert.equal(await page.getByRole('button', { name: 'Lưu căn hộ' }).isDisabled(), true)
  assert.equal(await area.inputValue(), '75', 'the typed area must be kept')
  await capture(page, 'e05-area-stale.png')
  await page.getByRole('button', { name: 'Tải lại dữ liệu mới' }).click()
  await page.getByText('Đã tải dữ liệu mới: diện tích hiện tại là 82,75 m².', { exact: false }).waitFor()
  assert.equal(await area.inputValue(), '75', 'reloading must not drop the typed area')
  await page.getByRole('button', { name: 'Lưu căn hộ' }).click()
  await page.getByRole('button', { name: 'Sửa diện tích' }).waitFor()
  assert.deepEqual(writes.at(-1).body, { areaM2: 75, version: 1 })
  assert.equal(apartment.version, 2)
  console.log('PASS E-05 | diện tích: 409 giữ số đã nhập, tải lại nhận version mới rồi lưu được.')

  // CX-5-01 and CX-12-01: the rate form opened at fee version 0; another tab then changed the method.
  // The session lives in memory, so move with the menu instead of reloading the page.
  await page.getByRole('link', { name: 'Danh mục phí' }).or(page.getByRole('button', { name: 'Danh mục phí' })).first().click()
  await page.getByRole('button', { name: 'Xem đơn giá' }).click()
  await page.getByRole('button', { name: 'Sửa đơn giá' }).click()
  const price = page.getByLabel('Đơn giá (đ/m²)')
  await price.fill('9000')
  Object.assign(fee, { calculationMethod: 'fixed', version: 1 })
  await page.getByRole('button', { name: 'Lưu đơn giá' }).click()
  await page.getByText(staleMessage).waitFor()
  assert.equal(writes.at(-1).body.version, 0)
  assert.equal(await page.getByRole('button', { name: 'Lưu đơn giá' }).isDisabled(), true)
  await capture(page, 'e05-rate-stale.png')
  await page.getByRole('button', { name: 'Tải lại dữ liệu mới' }).click()
  await page.getByText('Đã tải dữ liệu mới: loại phí đang tính cố định (đ/căn).', { exact: false }).waitFor()
  assert.equal(await page.getByLabel('Đơn giá (đ/căn)').inputValue(), '9000', 'the typed price must be kept')
  await capture(page, 'e05-rate-reloaded.png')
  await page.getByRole('button', { name: 'Lưu đơn giá' }).click()
  await page.getByText('Đã lưu đơn giá.').waitFor()
  assert.equal(writes.at(-1).body.version, 1)
  // The next form opened here must use the fee version returned by the save, not the stale list.
  await page.getByRole('button', { name: 'Thêm đơn giá' }).click()
  await page.getByLabel('Đơn giá (đ/căn)').fill('10000')
  await page.getByLabel('Ngày bắt đầu hiệu lực').fill('2027-01-01')
  await page.getByRole('button', { name: 'Lưu đơn giá' }).click()
  await page.getByText('Đã lưu đơn giá.').waitFor()
  assert.deepEqual(writes.at(-1), { method: 'POST', path: '/api/v1/billing/fees/1/rates',
    body: { unitPriceVnd: 10000, effectiveFrom: '2027-01-01', effectiveTo: null, version: 2 } })
  console.log('PASS E-05 | đơn giá: 409 khi loại phí đổi cách tính, tải lại đổi đơn vị, lần lưu sau dùng feeVersion mới.')
  await page.close()
} finally {
  await browser.close()
}
