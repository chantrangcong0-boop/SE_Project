import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// E-29 / CX-10-02. Run after an API-mode build. Every request is intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://e29-accounts.invalid'
const accounts = [
  { id: 2, username: 'u'.repeat(61) + 'A01', role: 'ACCOUNTANT', active: true },
  { id: 3, username: 'u'.repeat(61) + 'B02', role: 'ACCOUNTANT', active: false },
]
const evidence = process.env.ANCU_E29_EVIDENCE
if (evidence) await mkdir(evidence, { recursive: true })

async function assertFullNameVisible(heading, username) {
  assert.ok((await heading.innerText()).includes(username))
  const geometry = await heading.evaluate((element, name) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    let text
    while ((text = walker.nextNode())) {
      if (text.textContent.includes(name)) break
    }
    if (!text) throw new Error('Username text node is missing')
    const range = document.createRange()
    const offset = text.textContent.indexOf(name)
    range.setStart(text, offset)
    range.setEnd(text, offset + name.length)
    const headingBox = element.getBoundingClientRect()
    const containerBox = element.closest('dialog, .content-card').getBoundingClientRect()
    const bounds = { left: Math.max(0, headingBox.left, containerBox.left),
      right: Math.min(innerWidth, headingBox.right, containerBox.right),
      top: Math.max(0, headingBox.top, containerBox.top),
      bottom: Math.min(innerHeight, headingBox.bottom, containerBox.bottom) }
    const rects = [...range.getClientRects()].map(({ left, right, top, bottom }) => ({ left, right, top, bottom }))
    return { bounds, rects, clientWidth: element.clientWidth, scrollWidth: element.scrollWidth }
  }, username)
  assert.ok(geometry.rects.length > 0)
  assert.ok(geometry.scrollWidth <= geometry.clientWidth + 1, JSON.stringify(geometry))
  for (const rect of geometry.rects) {
    assert.ok(rect.left >= geometry.bounds.left - 1 && rect.right <= geometry.bounds.right + 1
      && rect.top >= geometry.bounds.top - 1 && rect.bottom <= geometry.bounds.bottom + 1,
    `Username is clipped: ${JSON.stringify(geometry)}`)
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
let passed = 0
try {
  for (const theme of ['light', 'dark']) {
    for (const width of [375, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: 'block' })
      page.setDefaultTimeout(5000)
      const writes = []
      await page.addInitScript(value => localStorage.setItem('an-cu-theme', value), theme)
      await page.route('**/*', async route => {
        const url = new URL(route.request().url())
        if (url.origin !== origin) return route.abort()
        const path = url.pathname
        if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
        if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
        if (path === '/api/v1/auth/login') return route.fulfill({ json: {
          accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800,
          user: { id: 1, username: 'demo', role: 'BQL' },
        } })
        if (path === '/api/v1/users' && route.request().method() === 'GET') return route.fulfill({ json: accounts })
        if (path.startsWith('/api/v1/users')) writes.push(path)
        return route.abort()
      })
      try {
        await page.goto(origin + '/?view=accounts')
        await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
        await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
        await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
        for (const account of accounts) {
          const toggle = page.locator(`#toggle-account-${account.id}`)
          await toggle.click()
          const dialog = page.getByRole('dialog', { name: new RegExp(account.username) })
          await dialog.getByRole('button', { name: 'Hủy', exact: true }).and(page.locator(':focus')).waitFor()
          if (evidence) await page.screenshot({ path: join(evidence, `${theme}-${width}-toggle-${account.id}.png`) })
          await assertFullNameVisible(dialog.getByRole('heading'), account.username)
          await page.keyboard.press('Escape')
          await toggle.and(page.locator(':focus')).waitFor()
          assert.equal(await dialog.count(), 0)
          passed++
          console.log(`PASS E-29 | ${theme} ${width}px | ${account.active ? 'Khóa' : 'Mở khóa'} | ${account.username.slice(-3)}`)

          const reset = page.locator(`#reset-account-${account.id}`)
          await reset.click()
          const form = page.getByRole('form', { name: `Đặt lại mật khẩu · ${account.username}` })
          await form.getByLabel('Mật khẩu tạm thời').and(page.locator(':focus')).waitFor()
          if (evidence) await page.screenshot({ path: join(evidence, `${theme}-${width}-reset-${account.id}.png`) })
          await assertFullNameVisible(form.getByRole('heading'), account.username)
          await form.getByRole('button', { name: 'Hủy', exact: true }).click()
          await reset.and(page.locator(':focus')).waitFor()
          assert.equal(await form.count(), 0)
          passed++
          console.log(`PASS E-29 | ${theme} ${width}px | Đặt lại mật khẩu | ${account.username.slice(-3)}`)
        }
        assert.deepEqual(writes, [])
      } finally { await page.close() }
    }
  }
  console.log(`E-29: ${passed}/${passed} browser scenarios passed. API responses are simulated.`)
} finally {
  await browser.close()
}
