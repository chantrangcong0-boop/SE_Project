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
const failures = []

// Each case starts from a fresh page and one resident, stored the way the server would keep it.
async function scenario(name, run) {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(4000)
  const resident = {
    id: 7, apartmentId: 101, fullName: 'Cư dân A', isHead: true, phone: null, gender: null, dateOfBirth: null,
    idNumber: null, relationship: null, movedInOn: '2026-01-01', status: 'ACTIVE', movedOutOn: null, version: 0,
  }
  const sent = []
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
    if (path === '/api/v1/apartments/101/residents') return route.fulfill({ json: [resident] })
    if (/^\/api\/v1\/apartments\/101\/(registrations|resident-events)$/.test(path)) return route.fulfill({ json: [] })
    if (path === '/api/v1/residents/7' && request.method() === 'PATCH') {
      const body = request.postDataJSON()
      sent.push(body)
      if (body.version !== resident.version) return route.fulfill({ status: 409,
        json: { code: 'STALE_DATA', field: 'version', message: 'Dữ liệu đã được người khác thay đổi.' } })
      Object.assign(resident, body, { version: resident.version + 1 })
      return route.fulfill({ json: resident })
    }
    return route.abort()
  })
  const button = label => page.getByRole('button', { name: label, exact: true })
  try {
    await page.goto(origin + '/?view=apartments')
    await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
    await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(16).toString('hex'))
    await button('Đăng nhập').click()
    await button('Xem chi tiết căn hộ A101').click()
    await run({ page, button, resident, sent, form: page.locator('.resident-form') })
    console.log('PASS ' + name)
  } catch (error) {
    failures.push(name)
    console.log('FAIL ' + name + ': ' + error.message.split('\n')[0])
  } finally {
    await page.close()
  }
}

// Someone else adds a phone number and removes the head while the edit form is open.
const changedByOther = { isHead: false, phone: '0911111111', gender: 'MALE', dateOfBirth: '1990-05-20', version: 1 }

await scenario('Ô không sửa lấy giá trị mới và không bị gửi đi', async ({ button, form, resident, sent }) => {
  await button('Sửa').click()
  await form.getByLabel('Quan hệ với chủ hộ').fill('Bố')
  Object.assign(resident, changedByOther)
  await button('Xác nhận').click()
  await button('Tải lại dữ liệu mới').click()
  await form.getByRole('status').waitFor()
  assert.equal(await form.getByLabel('Số điện thoại').inputValue(), '0911111111')
  assert.equal(await form.getByLabel('Giới tính').inputValue(), 'MALE')
  assert.equal(await form.getByLabel('Ngày sinh').inputValue(), '1990-05-20')
  assert.equal(await form.getByLabel('Là chủ hộ').isChecked(), false)
  assert.equal(await form.getByLabel('Quan hệ với chủ hộ').inputValue(), 'Bố')
  await button('Xác nhận').click()
  await form.waitFor({ state: 'detached' })
  assert.deepEqual(sent.at(-1), { relationship: 'Bố', version: 1 })
  assert.deepEqual({ ...resident, ...changedByOther, relationship: 'Bố', version: 2 }, resident)
})

await scenario('Ô cả hai cùng sửa giữ giá trị người dùng nhập', async ({ button, form, resident, sent }) => {
  await button('Sửa').click()
  await form.getByLabel('Số điện thoại').fill('0922222222')
  Object.assign(resident, changedByOther)
  await button('Xác nhận').click()
  await button('Tải lại dữ liệu mới').click()
  await form.getByRole('status').waitFor()
  await button('Xác nhận').click()
  await form.waitFor({ state: 'detached' })
  assert.deepEqual(sent.at(-1), { phone: '0922222222', version: 1 })
})

await scenario('Bị đổi lần nữa sau khi tải lại vẫn không đè', async ({ button, form, resident, sent }) => {
  await button('Sửa').click()
  await form.getByLabel('Quan hệ với chủ hộ').fill('Bố')
  for (const phone of ['0911111111', '0933333333']) {
    Object.assign(resident, { phone, version: resident.version + 1 })
    await button('Xác nhận').click()
    await button('Tải lại dữ liệu mới').click()
    await form.getByRole('status').waitFor()
  }
  await button('Xác nhận').click()
  await form.waitFor({ state: 'detached' })
  assert.deepEqual(sent.at(-1), { relationship: 'Bố', version: 2 })
})

await browser.close()
assert.deepEqual(failures, [])
console.log('PASS F-15')
