import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { after, test } from 'node:test'

// Run after an API-mode build. Intercept all requests, including login.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://campaign-name-paste.invalid'
const campaigns = '/api/v1/donations/campaigns'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
after(() => browser.close())

const prefix = 'Quỹ hỗ trợ '.padEnd(119, 'a')
const cases = [
  { label: '120 characters', input: prefix + 'A' },
  { label: 'surrounding spaces', input: ' ' + prefix + 'B ' },
  { label: 'Unicode whitespace', input: '\u00a0' + prefix + 'C\u2003' },
  { label: '120 code points including emoji', input: prefix + '🌱' },
  { label: '121 characters', input: prefix + 'DZ', rejected: true },
]

async function checkPaste(t, width, theme, { input, rejected }) {
  const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width, height: 900 } })
  t.after(() => page.close())
  page.setDefaultTimeout(5000)
  await page.addInitScript(value => localStorage.setItem('an-cu-theme', value), theme)
  const posts = []
  let saved = null
  await page.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin !== origin) return route.abort()
    const path = url.pathname
    if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
    if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
    if (path === '/api/v1/auth/login') return route.fulfill({ json: {
      accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800,
      user: { id: 1, username: 'demo', role: 'BQL' },
    } })
    if (path === campaigns && request.method() === 'GET') return route.fulfill({ json: saved ? [saved] : [] })
    if (path === campaigns && request.method() === 'POST') {
      const body = request.postDataJSON()
      posts.push(body.name)
      // DonationService.text counts Unicode code points after trimming.
      if (Array.from(body.name.trim()).length > 120) return route.fulfill({ status: 400, json: {
        code: 'VALIDATION_ERROR', field: 'name', message: 'Tối đa 120 ký tự.',
      } })
      saved = { ...body, id: 5, status: 'OPEN', donationCount: 0, apartmentCount: 0, totalVndExact: '0' }
      return route.fulfill({ status: 201, json: saved })
    }
    if (path === campaigns + '/5/donations') return route.fulfill({ json: [] })
    return route.abort()
  })

  await page.goto(origin + '/?view=donations')
  await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
  await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.getByText('Chưa có đợt đóng góp.', { exact: true }).waitFor()
  assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
  await page.getByRole('button', { name: 'Tạo đợt', exact: true }).click()
  const form = page.getByRole('form', { name: 'Tạo đợt đóng góp' })
  await form.getByLabel('Mã đợt', { exact: true }).fill('QUY')
  await form.getByLabel('Bắt đầu', { exact: true }).fill('2026-12-01')
  const name = form.getByLabel('Tên đợt', { exact: true })
  await name.focus()
  // insertText follows the browser's paste limit, which fill can bypass.
  await page.keyboard.insertText(input)
  const pasted = await name.inputValue()
  const response = page.waitForResponse(r => r.url() === origin + campaigns && r.request().method() === 'POST')
  await form.getByRole('button', { name: 'Tạo đợt', exact: true }).click()
  const status = (await response).status()
  assert.equal(pasted, input, 'Paste lost characters before validation. POST length = ' + Array.from(posts[0]).length + ', HTTP ' + status)
  assert.deepEqual(posts, [input.trim()])
  if (rejected) {
    assert.equal(status, 400)
    await form.locator('.field-error').getByText('Tối đa 120 ký tự.', { exact: true }).waitFor()
    assert.equal(await name.getAttribute('aria-invalid'), 'true')
    assert.equal(await name.inputValue(), input)
    assert.equal(saved, null)
  } else {
    assert.equal(status, 201)
    await page.getByRole('cell', { name: input.trim(), exact: true }).waitFor()
    assert.equal(saved.name, input.trim())
    assert.equal(await form.count(), 0)
  }
}

for (const theme of ['light', 'dark']) {
  for (const width of [375, 1280]) {
    for (const scenario of cases) {
      test([theme, width + 'px', scenario.label].join(' | '), t => checkPaste(t, width, theme, scenario))
    }
  }
}
