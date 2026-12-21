import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// Run from the repo root after an API-mode build. All requests stay in the browser fixture.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://apartments.invalid'
const apartment = { id: 101, code: 'A101', areaM2: 70, version: 0 }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(5000)
  const button = name => page.getByRole('button', { name, exact: true })
  const residents = ['A', 'B'].map((name, index) => ({
    id: index + 1, apartmentId: 101, fullName: 'Cư dân ' + name,
    isHead: false, phone: null, status: 'ACTIVE', movedOutOn: null, version: 0,
  }))
  const existing = {
    id: 11, apartmentId: 101, residentId: 1, residentName: 'Cư dân A', kind: 'TEMP_ABSENCE',
    startsOn: '2025-01-01', endsOn: null, address: null, reason: 'Đi công tác', createdAt: '2025-01-01T00:00:00Z',
  }
  const endError = 'Chưa thể kết thúc khai báo của A.'
  const formError = 'Kiểm tra lý do của B.'
  let ends = 0
  let saves = 0
  let saved
  await page.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname
    if (url.origin !== origin) return route.abort()
    if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
    if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
    if (path === '/api/v1/auth/login') return route.fulfill({ json: {
      accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800,
      user: { id: 1, username: 'demo', role: 'BQL' },
    } })
    if (path === '/api/v1/apartments') return route.fulfill({ json: [apartment] })
    if (path === '/api/v1/apartments/101') return route.fulfill({ json: apartment })
    if (path === '/api/v1/apartments/101/residents') return route.fulfill({ json: residents })
    if (path === '/api/v1/apartments/101/registrations') return route.fulfill({ json: saved ? [existing, saved] : [existing] })
    if (path === '/api/v1/apartments/101/resident-events') return route.fulfill({ json: [] })
    if (path === '/api/v1/registrations/11/end' && request.method() === 'POST') {
      if (++ends === 1) return route.fulfill({ status: 409, json: { code: 'CONFLICT', message: endError } })
      existing.endsOn = request.postDataJSON().endedOn
      return route.fulfill({ json: existing })
    }
    if (path === '/api/v1/residents/2/registrations' && request.method() === 'POST') {
      if (++saves === 1) return route.fulfill({ status: 400,
        json: { code: 'VALIDATION_ERROR', field: 'reason', message: formError } })
      saved = { ...existing, id: 12, residentId: 2, residentName: 'Cư dân B', ...request.postDataJSON() }
      return route.fulfill({ status: 201, json: saved })
    }
    return route.abort()
  })

  await page.goto(origin + '/?view=apartments')
  await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
  await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(16).toString('hex'))
  await button('Đăng nhập').click()
  // F-07 / CX-22-02. Keep B's form and validation independent of both outcomes for A.
  await button('Xem chi tiết căn hộ A101').click()
  await button('Khai báo mới').click()
  const form = page.getByRole('form', { name: 'Khai báo tạm trú / tạm vắng' })
  const draft = { residentId: '2', kind: 'TEMP_RESIDENCE', startsOn: '2026-02-10', endsOn: '2026-02-15',
    address: 'Địa chỉ thử', reason: 'Thăm thân' }
  const readDraft = () => form.evaluate(el => Object.fromEntries(new FormData(el)))
  for (const [name, value] of Object.entries(draft)) {
    const field = form.locator('[name="' + name + '"]')
    if (name === 'residentId' || name === 'kind') await field.selectOption(value)
    else await field.fill(value)
  }
  await button('Lưu khai báo').click()
  await form.getByText(formError).first().waitFor()
  await button('Kết thúc hôm nay').click()
  await page.getByText(endError).waitFor()
  assert.deepEqual(await readDraft(), draft)
  const misplacedError = await form.getByText(endError).count()
  await button('Kết thúc hôm nay').click()
  await page.getByText('Đã kết thúc', { exact: true }).waitFor()
  assert.equal(await form.isVisible(), true, 'Ending A must keep B’s draft open')
  assert.equal(misplacedError, 0, 'Ending errors belong outside the registration form')
  assert.deepEqual(await readDraft(), draft)
  assert.equal(await form.getByText(formError).first().isVisible(), true)
  assert.equal(await page.getByText(endError).count(), 0)
  await form.locator('[name="reason"]').fill('Thăm gia đình')
  await button('Lưu khai báo').click()
  await page.getByText('Đã lưu khai báo.').waitFor()
  assert.equal(await form.count(), 0)
  assert.equal(saved.reason, 'Thăm gia đình')
  assert.deepEqual([ends, saves], [2, 2])
  console.log('PASS F-07 / CX-22-02')
} finally {
  await browser.close()
}
