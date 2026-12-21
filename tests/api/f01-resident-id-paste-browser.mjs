import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// F-01 / CX-4-02: insertText exercises maxlength just like pasting, unlike fill.
// Run from the repo root after an API-mode build. Every API request is intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://f01-resident-paste.invalid'

const apartment = { id: 101, code: 'A101', areaM2: 70, version: 0 }
let resident = {
  id: 1001,
  apartmentId: 101,
  fullName: 'Nguyễn Văn A',
  phone: '0900000001',
  isHead: true,
  status: 'ACTIVE',
  movedOutOn: null,
  gender: 'MALE',
  dateOfBirth: '1990-05-20',
  idNumber: '0077',
  relationship: 'Chủ hộ',
  movedInOn: '2026-12-01',
  version: 0,
}

const writes = []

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
    if (path === '/api/v1/apartments/101/residents' && request.method() === 'GET') return route.fulfill({ json: [resident] })
    if (path === '/api/v1/apartments/101/resident-events') return route.fulfill({ json: [] })
    if (path === '/api/v1/apartments/101/registrations') return route.fulfill({ json: [] })
    if (path === '/api/v1/apartments/101/vehicles') return route.fulfill({ json: [] })
    if (path === '/api/v1/apartments/101/receivables') return route.fulfill({ json: [] })
    if (path === '/api/v1/residents/1001' && request.method() === 'PATCH') {
      const body = request.postDataJSON()
      writes.push(body)
      if (typeof body.fullName === 'string' && body.fullName.trim().length > 120) {
        return route.fulfill({ status: 400, json: { code: 'VALIDATION_ERROR', field: 'fullName', message: 'Họ tên phải có từ 1 đến 120 ký tự.' } })
      }
      if (typeof body.phone === 'string' && body.phone.trim().length > 20) {
        return route.fulfill({ status: 400, json: { code: 'VALIDATION_ERROR', field: 'phone', message: 'Số điện thoại gồm 8 đến 15 chữ số, tối đa 20 ký tự kể cả dấu cách, dấu chấm hoặc gạch.' } })
      }
      if (typeof body.relationship === 'string' && body.relationship.trim().length > 40) {
        return route.fulfill({ status: 400, json: { code: 'VALIDATION_ERROR', field: 'relationship', message: 'Quan hệ với chủ hộ tối đa 40 ký tự.' } })
      }
      resident = {
        ...resident,
        ...(Object.hasOwn(body, 'fullName') ? { fullName: body.fullName.trim() } : {}),
        ...(Object.hasOwn(body, 'phone') ? { phone: body.phone ? body.phone.trim() : null } : {}),
        ...(Object.hasOwn(body, 'relationship') ? { relationship: body.relationship ? body.relationship.trim() : null } : {}),
        ...(Object.hasOwn(body, 'idNumber') ? { idNumber: body.idNumber ? body.idNumber.slice(-4) : null } : {}),
        version: resident.version + 1,
      }
      return route.fulfill({ json: resident })
    }
    return route.abort()
  })

  async function pasteInto(locator, value) {
    await locator.click()
    await page.keyboard.press('Control+a')
    await page.keyboard.press('Backspace')
    await page.keyboard.insertText(value)
  }

  await page.goto(origin + '/')
  await page.getByLabel('Tài khoản', { exact: true }).fill('demo_bql')
  await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.getByRole('button', { name: 'Xem chi tiết căn hộ A101', exact: true }).click()

  const card = page.locator('.residents-card').first()
  await card.getByText('CCCD: ••••••••0077').waitFor()

  // Ca 1: Dán 13 chữ số vào ô CCCD -> không cắt ngầm, báo lỗi và không gửi request nào.
  await card.getByRole('button', { name: 'Sửa', exact: true }).click()
  const form = card.locator('form.resident-form')
  const idInput = form.getByLabel('Số CCCD (12 chữ số)')
  await pasteInto(idInput, '9001090000012')
  assert.equal(await idInput.inputValue(), '9001090000012', 'Ô CCCD phải giữ đủ 13 chữ số đã dán')
  await form.getByRole('button', { name: 'Xác nhận', exact: true }).click()
  await form.getByRole('alert').getByText('Số CCCD gồm đúng 12 chữ số.', { exact: true }).waitFor()
  assert.equal(writes.length, 0, 'Không được gửi request khi CCCD dài hơn 12 số')
  assert.equal(resident.idNumber, '0077')

  // Ca 2: Dán 12 chữ số có khoảng trắng đầu/cuối -> lưu đúng 12 số.
  await pasteInto(idInput, '  001090000088  ')
  assert.equal(await idInput.inputValue(), '  001090000088  ', 'Ô CCCD phải giữ khoảng trắng đầu/cuối trước khi kiểm tra')
  await form.getByRole('button', { name: 'Xác nhận', exact: true }).click()
  await card.getByText('CCCD: ••••••••0088').waitFor()
  assert.equal(writes.length, 1)
  assert.deepEqual(writes[0], { idNumber: '001090000088', version: 0 })

  // Ca 3: Dán họ tên (120), SĐT (20), quan hệ (40) có khoảng trắng đầu/cuối -> không bị cắt cụt.
  await card.getByRole('button', { name: 'Sửa', exact: true }).click()
  const longName = 'A'.repeat(120)
  const longPhone = '0'.repeat(20)
  const longRel = 'B'.repeat(40)
  const nameInput = form.getByLabel('Họ và tên', { exact: true })
  const phoneInput = form.getByLabel('Số điện thoại', { exact: true })
  const relInput = form.getByLabel('Quan hệ với chủ hộ', { exact: true })

  await pasteInto(nameInput, ' ' + longName + ' ')
  await pasteInto(phoneInput, ' ' + longPhone + ' ')
  await pasteInto(relInput, ' ' + longRel + ' ')
  assert.equal(await nameInput.inputValue(), ' ' + longName + ' ')
  assert.equal(await phoneInput.inputValue(), ' ' + longPhone + ' ')
  assert.equal(await relInput.inputValue(), ' ' + longRel + ' ')
  await form.getByRole('button', { name: 'Xác nhận', exact: true }).click()
  await card.getByText('SĐT: ' + longPhone).waitFor()
  assert.equal(writes.length, 2)
  assert.deepEqual(writes[1], {
    fullName: longName,
    phone: longPhone,
    relationship: longRel,
    version: 1,
  })

  // Ca 4: Dán SĐT 21 ký tự -> không bị cắt còn 20, gửi lên và nhận lỗi 400 từ server.
  await card.getByRole('button', { name: 'Sửa', exact: true }).click()
  await pasteInto(form.getByLabel('Số điện thoại', { exact: true }), '0'.repeat(21))
  assert.equal(await form.getByLabel('Số điện thoại', { exact: true }).inputValue(), '0'.repeat(21))
  await form.getByRole('button', { name: 'Xác nhận', exact: true }).click()
  await form.getByRole('alert').getByText('Số điện thoại gồm 8 đến 15 chữ số, tối đa 20 ký tự kể cả dấu cách, dấu chấm hoặc gạch.', { exact: true }).waitFor()
  assert.equal(writes.length, 3)

  console.log('PASS F-01 | Ô CCCD giữ nguyên 13 số (báo lỗi, 0 request), lưu đúng 12 số có khoảng trắng, không cắt họ tên/SĐT/quan hệ.')
} finally {
  await browser.close()
}
