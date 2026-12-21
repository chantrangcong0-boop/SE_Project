import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// Regression for long usernames overflowing account cards on small screens.
// Run after an API-mode build. All requests are intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://account-list-names.invalid'
const accounts = [
  { id: 1, username: 's'.repeat(61) + 'ME1', role: 'BQL', active: true },
  { id: 2, username: 'u'.repeat(61) + 'A01', role: 'ACCOUNTANT', active: true },
  { id: 3, username: 'u'.repeat(61) + 'B02', role: 'ACCOUNTANT', active: false },
  { id: 4, username: 'ketoan', role: 'ACCOUNTANT', active: true },
]

async function assertNameFits(header, username, mobile) {
  const geometry = await header.evaluate((element, name) => {
    const text = [...element.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent === name)
    if (!text) throw new Error('Full username text node is missing')
    const range = document.createRange()
    range.selectNodeContents(text)
    const box = element.getBoundingClientRect()
    const scroll = element.closest('.table-scroll')
    const scrollBox = scroll.getBoundingClientRect()
    const rects = [...range.getClientRects()].map(({ left, right, top, bottom }) => ({ left, right, top, bottom }))
    const self = element.querySelector('.account-self')?.getBoundingClientRect()
    return { rects, left: Math.max(0, box.left, scrollBox.left),
      right: Math.min(innerWidth, box.right, scrollBox.right), top: box.top, bottom: box.bottom,
      clientWidth: element.clientWidth, scrollWidth: element.scrollWidth,
      containerWidth: scroll.clientWidth, containerScrollWidth: scroll.scrollWidth,
      pageWidth: document.documentElement.clientWidth, pageScrollWidth: document.documentElement.scrollWidth,
      selfTop: self?.top }
  }, username)
  assert.ok(geometry.rects.length > 0)
  assert.ok(geometry.pageScrollWidth <= geometry.pageWidth + 1, JSON.stringify(geometry))
  if (!mobile) return
  assert.ok(geometry.scrollWidth <= geometry.clientWidth + 1, `Username overflows its cell: ${JSON.stringify(geometry)}`)
  assert.ok(geometry.containerScrollWidth <= geometry.containerWidth + 1, `Account cards scroll horizontally: ${JSON.stringify(geometry)}`)
  for (const rect of geometry.rects) {
    assert.ok(rect.left >= geometry.left - 1 && rect.right <= geometry.right + 1
      && rect.top >= geometry.top - 1 && rect.bottom <= geometry.bottom + 1,
    `Username is clipped: ${JSON.stringify(geometry)}`)
  }
  if (geometry.selfTop !== undefined) {
    assert.ok(geometry.selfTop >= Math.max(...geometry.rects.map(rect => rect.bottom)) - 1,
      'Current-account label overlaps the username')
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
let passed = 0
try {
  for (const theme of ['light', 'dark']) {
    for (const width of [375, 320, 640, 768, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: 'block' })
      page.setDefaultTimeout(5000)
      await page.addInitScript(value => localStorage.setItem('an-cu-theme', value), theme)
      const writes = []
      await page.route('**/*', async route => {
        const url = new URL(route.request().url())
        if (url.origin !== origin) return route.abort()
        const path = url.pathname
        if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
        if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
        if (path === '/api/v1/auth/login') return route.fulfill({ json: {
          accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800,
          user: { id: 1, username: accounts[0].username, role: 'BQL' },
        } })
        if (path === '/api/v1/users' && route.request().method() === 'GET') return route.fulfill({ json: accounts })
        if (path.startsWith('/api/v1/users')) writes.push(path)
        return route.abort()
      })
      try {
        await page.goto(origin + '/?view=accounts')
        await page.getByLabel('Tài khoản', { exact: true }).fill(accounts[0].username)
        await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
        await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
        for (const account of accounts) {
          const header = page.getByRole('rowheader').filter({ hasText: account.username })
          await header.scrollIntoViewIfNeeded()
          await assertNameFits(header, account.username, width <= 640)
          const row = page.getByRole('row').filter({ has: header })
          await row.locator('[data-label="Vai trò"]').getByText(account.role === 'BQL' ? 'Ban quản lý' : 'Kế toán', { exact: true }).waitFor()
          await row.locator('[data-label="Trạng thái"]').getByText(account.active ? 'Đang hoạt động' : 'Đã khóa', { exact: true }).waitFor()
          const toggle = row.locator(`#toggle-account-${account.id}`)
          assert.equal(await toggle.isDisabled(), account.id === 1)
          if (account.id !== 1) {
            await toggle.click()
            const dialog = page.getByRole('dialog', { name: new RegExp(account.username) })
            await dialog.getByRole('button', { name: 'Hủy', exact: true }).and(page.locator(':focus')).waitFor()
            await page.keyboard.press('Escape')
            await toggle.and(page.locator(':focus')).waitFor()
          }
          const reset = row.locator(`#reset-account-${account.id}`)
          await reset.click()
          const form = page.getByRole('form', { name: `Đặt lại mật khẩu · ${account.username}` })
          await form.getByLabel('Mật khẩu tạm thời').and(page.locator(':focus')).waitFor()
          await form.getByRole('button', { name: 'Hủy', exact: true }).click()
          await reset.and(page.locator(':focus')).waitFor()
        }
        assert.deepEqual(writes, [])
        passed++
        console.log(`PASS account list names | ${theme} ${width}px | Full names, status, actions and focus`)
      } finally { await page.close() }
    }
  }
  console.log(`Account list names: ${passed}/${passed} browser scenarios passed. API responses are simulated.`)
} finally {
  await browser.close()
}
