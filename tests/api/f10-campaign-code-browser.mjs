import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// F-10 / CX-4-02: insertText exercises maxlength just like pasting, unlike fill.
// Run after an API-mode build. Every API request is intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://f10-campaign-code.invalid'
const root = '/api/v1/donations/campaigns'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
let passed = 0
try {
  for (const theme of ['light', 'dark']) {
    for (const width of [375, 1280]) {
      for (const input of [' ' + 'Q'.repeat(31) + 'A' + ' ', 'Q'.repeat(32) + 'B', '\u00a0' + 'Q'.repeat(31) + 'C' + '\u00a0']) {
        const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width, height: 900 } })
        page.setDefaultTimeout(4000)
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
          if (path === root && request.method() === 'GET') return route.fulfill({ json: saved ? [saved] : [] })
          if (path === root && request.method() === 'POST') {
            const body = request.postDataJSON()
            posts.push(body.code)
            if (body.code.length > 32) return route.fulfill({ status: 400, json: {
              code: 'VALIDATION_ERROR', field: 'code', message: 'Tối đa 32 ký tự.',
            } })
            saved = { ...body, id: 5, status: 'OPEN', donationCount: 0, apartmentCount: 0, totalVndExact: '0' }
            return route.fulfill({ status: 201, json: saved })
          }
          if (path === root + '/5/donations') return route.fulfill({ json: [] })
          return route.abort()
        })
        try {
          await page.goto(origin + '/?view=donations')
          await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
          await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
          await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
          await page.getByText('Chưa có đợt đóng góp.', { exact: true }).waitFor()
          await page.getByRole('button', { name: 'Tạo đợt', exact: true }).click()
          const form = page.getByRole('form', { name: 'Tạo đợt đóng góp', exact: true })
          const code = form.getByLabel('Mã đợt', { exact: true })
          await code.focus()
          await page.keyboard.insertText(input)
          assert.equal(await code.inputValue(), input, 'Pasting must preserve every character before validation')
          await form.getByLabel('Tên đợt', { exact: true }).fill('Quỹ F-10')
          await form.getByLabel('Bắt đầu', { exact: true }).fill('2026-12-01')
          await form.getByRole('button', { name: 'Tạo đợt', exact: true }).click()
          if (input.trim().length === 32) {
            await page.getByRole('rowheader', { name: input.trim(), exact: true }).waitFor()
            assert.equal(saved.code, input.trim())
            assert.equal(await form.count(), 0)
          } else {
            await form.locator('.field-error').getByText('Tối đa 32 ký tự.', { exact: true }).waitFor()
            assert.equal(await code.getAttribute('aria-invalid'), 'true')
            assert.equal(await code.inputValue(), input)
            assert.equal(saved, null)
          }
          assert.deepEqual(posts, [input.trim()])
          assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
          passed++
          console.log(`PASS F-10 | ${theme} ${width}px | Pasted ${input.length} characters, normalized ${input.trim().length}`)
        } finally { await page.close() }
      }
    }
  }
  console.log(`F-10: ${passed}/${passed} browser scenarios passed. API responses are simulated.`)
} finally { await browser.close() }
