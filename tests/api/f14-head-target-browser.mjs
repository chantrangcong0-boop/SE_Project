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
async function scenario(name, isHead, run) {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(4000)
  const resident = {
    id: 7, apartmentId: 101, fullName: 'Cư dân A', isHead, phone: null, status: 'ACTIVE', movedOutOn: null, version: 0,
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
      resident.isHead = body.isHead
      resident.version += 1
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

for (const [action, isHead, opposite] of [['Bỏ chủ hộ', true, 'Đặt chủ hộ'], ['Đặt chủ hộ', false, 'Bỏ chủ hộ']]) {
  await scenario(action + ' rồi Xác nhận thì đổi ngay', isHead, async ({ button, form, resident, sent }) => {
    await button(action).click()
    assert.match(await form.innerText(), /Cư dân A #7/)
    await button('Xác nhận').click()
    await button(opposite).waitFor()
    assert.deepEqual(sent, [{ isHead: !isHead, version: 0 }])
    assert.equal(resident.isHead, !isHead)
  })

  await scenario(action + ' khi người khác đã đổi xong thì không đảo lại', isHead, async ({ button, form, resident, sent }) => {
    await button(action).click()
    Object.assign(resident, { isHead: !isHead, version: 1 })
    await button('Xác nhận').click()
    await button('Tải lại dữ liệu mới').click()
    await form.getByRole('status').waitFor()
    assert.match(await form.getByRole('status').innerText(), /không còn gì để đổi/)
    assert.equal(await button('Xác nhận').isDisabled(), true)
    await button('Hủy').click()
    await button(opposite).waitFor()
    assert.equal(sent.length, 1)
    assert.equal(resident.isHead, !isHead)
  })

  await scenario(action + ' khi người khác chỉ sửa thông tin khác thì vẫn đổi được', isHead, async ({ button, form, resident, sent }) => {
    await button(action).click()
    Object.assign(resident, { phone: '0900000001', version: 1 })
    await button('Xác nhận').click()
    await button('Tải lại dữ liệu mới').click()
    await form.getByRole('status').waitFor()
    await button('Xác nhận').click()
    await button(opposite).waitFor()
    assert.deepEqual(sent.at(-1), { isHead: !isHead, version: 1 })
  })
}

await browser.close()
assert.deepEqual(failures, [])
console.log('PASS F-14 / CX-7-04')
