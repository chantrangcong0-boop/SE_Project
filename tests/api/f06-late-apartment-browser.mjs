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
  const apartments = [apartment]
  const delayed = Promise.withResolvers()
  let creates = 0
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
    if (path === '/api/v1/apartments' && request.method() === 'POST') {
      const body = request.postDataJSON()
      creates++
      if (body.code === 'Z21') await delayed.promise
      const saved = { id: 101 + creates, version: 0, ...body }
      apartments.push(saved)
      return route.fulfill({ status: 201, json: saved })
    }
    if (path === '/api/v1/apartments') {
      const code = url.searchParams.get('code')
      return route.fulfill({ json: code ? apartments.filter(item => item.code === code) : apartments })
    }
    const detail = apartments.find(item => path === '/api/v1/apartments/' + item.id)
    if (detail) return route.fulfill({ json: detail })
    if (path.endsWith('/residents')) return route.fulfill({ json: [] })
    return route.abort()
  })

  await page.goto(origin + '/?view=apartments')
  await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
  await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(16).toString('hex'))
  await button('Đăng nhập').click()
  async function create(code) {
    await button('Thêm căn hộ').click()
    const form = page.getByRole('form', { name: 'Thông tin căn hộ mới' })
    await form.getByLabel('Mã căn hộ').fill(code)
    await form.getByLabel('Diện tích (m²)').fill('70')
    const posted = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith('/apartments'))
    await button('Lưu căn hộ').click()
    assert.equal((await posted).postDataJSON().code, code)
  }

  // F-06 / CX-21-01. Resolve the pending create only after editing another apartment.
  await create('Z21')
  await page.keyboard.press('Control+k')
  const search = page.locator('#workspace-search-input')
  await search.fill('A101')
  await search.press('Enter')
  await button('Sửa diện tích').click()
  const area = page.getByRole('form', { name: 'Sửa diện tích' }).getByLabel('Diện tích (m²)')
  await area.fill('91.27')
  const before = page.url()
  delayed.resolve()
  // The hidden list must have refreshed before checking that the current detail was preserved.
  await page.getByRole('button', { name: 'Xem chi tiết căn hộ Z21', includeHidden: true }).waitFor({ state: 'attached' })
  assert.equal(page.url(), before)
  assert.equal(await area.inputValue(), '91.27')
  assert.equal(await area.evaluate(input => document.activeElement === input), true)
  const notice = page.getByRole('status').filter({ hasText: 'Đã tạo căn Z21' })
  await notice.waitFor()
  await button('Quay lại danh sách').click()
  await button('Xem chi tiết căn hộ Z21').waitFor()
  assert.equal(await notice.count(), 0)

  // Normal completion from the visible list still opens the newly created apartment.
  await create('Z22')
  await page.getByRole('heading', { name: 'Z22', exact: true }).waitFor()
  assert.equal(new URL(page.url()).searchParams.get('apartmentId'), '103')
  assert.equal(creates, 2)
  console.log('PASS F-06 / CX-21-01')
} finally {
  await browser.close()
}
