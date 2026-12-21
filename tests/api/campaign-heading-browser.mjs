import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// Regression for clipped campaign detail headings. Run after an API-mode build.
// All requests are intercepted; no real campaign is changed.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://campaign-heading.invalid'
const root = '/api/v1/donations/campaigns'
const base = { description: null, startsOn: '2026-12-01', endsOn: null, status: 'OPEN',
  donationCount: 0, apartmentCount: 0, totalVndExact: '0' }
const campaigns = [
  { ...base, id: 5, code: 'Q'.repeat(31) + '1', name: 'W'.repeat(119) + 'A' },
  { ...base, id: 6, code: 'Q'.repeat(31) + '2', name: 'W'.repeat(119) + 'B' },
  { ...base, id: 7, code: 'QUY', name: 'Quỹ chung cư' },
]

async function assertHeadingFits(detail, title) {
  const heading = detail.getByRole('heading', { name: title, exact: true })
  assert.equal(await heading.innerText(), title)
  const geometry = await heading.evaluate(element => {
    const range = document.createRange()
    range.selectNodeContents(element)
    const box = element.getBoundingClientRect()
    const card = element.closest('.content-card').getBoundingClientRect()
    const header = element.closest('.card-header')
    return { left: Math.max(0, box.left, card.left), right: Math.min(innerWidth, box.right, card.right),
      top: box.top, bottom: box.bottom, clientWidth: element.clientWidth, scrollWidth: element.scrollWidth,
      pageWidth: document.documentElement.clientWidth, pageScrollWidth: document.documentElement.scrollWidth,
      rects: [...range.getClientRects()].map(({ left, right, top, bottom }) => ({ left, right, top, bottom })),
      buttons: [...header.querySelectorAll('button')].map(button => {
        const rect = button.getBoundingClientRect()
        return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }
      }) }
  })
  assert.ok(geometry.rects.length > 0)
  assert.ok(geometry.scrollWidth <= geometry.clientWidth + 1, `Heading overflows: ${JSON.stringify(geometry)}`)
  assert.ok(geometry.pageScrollWidth <= geometry.pageWidth + 1, `Page overflows: ${JSON.stringify(geometry)}`)
  for (const rect of geometry.rects) {
    assert.ok(rect.left >= geometry.left - 1 && rect.right <= geometry.right + 1
      && rect.top >= geometry.top - 1 && rect.bottom <= geometry.bottom + 1,
    `Heading is clipped: ${JSON.stringify(geometry)}`)
    for (const button of geometry.buttons) {
      assert.ok(rect.right <= button.left + 1 || rect.left >= button.right - 1
        || rect.bottom <= button.top + 1 || rect.top >= button.bottom - 1,
      `Heading overlaps an action: ${JSON.stringify(geometry)}`)
    }
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
let passed = 0
try {
  for (const theme of ['light', 'dark']) {
    for (const role of ['BQL', 'ACCOUNTANT']) {
      for (const width of [375, 320, 640, 1280]) {
        const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width, height: 900 } })
        page.setDefaultTimeout(4000)
        await page.addInitScript(value => localStorage.setItem('an-cu-theme', value), theme)
        const writes = []
        await page.route('**/*', async route => {
          const request = route.request()
          const url = new URL(request.url())
          if (url.origin !== origin) return route.abort()
          const path = url.pathname
          if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
          if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
          if (path === '/api/v1/auth/login') return route.fulfill({ json: {
            accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800,
            user: { id: 1, username: 'demo', role },
          } })
          if (request.method() !== 'GET') { writes.push(path); return route.abort() }
          if (path === root) return route.fulfill({ json: campaigns })
          if (/^\/api\/v1\/donations\/campaigns\/[567]\/donations$/.test(path)) return route.fulfill({ json: [] })
          if (path === '/api/v1/apartments') return route.fulfill({ json: [{ id: 101, code: 'A101' }] })
          return route.abort()
        })
        try {
          await page.goto(origin + '/?view=donations')
          await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
          await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
          await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
          assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
          for (const campaign of campaigns) {
            const title = `${campaign.code} · ${campaign.name}`
            await page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: campaign.code, exact: true }) })
              .getByRole('button', { name: 'Xem chi tiết', exact: true }).click()
            const detail = page.getByRole('region', { name: title, exact: true })
            await detail.getByText('Chưa có khoản đóng góp.', { exact: true }).waitFor()
            await assertHeadingFits(detail, title)
            const refresh = detail.getByRole('button', { name: 'Tải lại', exact: true })
            await refresh.click()
            await detail.getByText('Chưa có khoản đóng góp.', { exact: true }).waitFor()
            assert.equal(await refresh.isEnabled(), true)
            await assertHeadingFits(detail, title)
            const close = detail.getByRole('button', { name: 'Kết thúc đợt', exact: true })
            if (role === 'BQL') {
              page.once('dialog', dialog => dialog.dismiss())
              await close.click()
            } else {
              assert.equal(await close.count(), 0)
              await detail.getByRole('form', { name: 'Ghi nhận đóng góp', exact: true }).waitFor()
            }
          }
          assert.deepEqual(writes, [])
          passed++
          console.log(`PASS campaign heading | ${theme} ${role} ${width}px | Full titles, distinct suffixes, reload and actions`)
        } finally { await page.close() }
      }
    }
  }
  console.log(`Campaign heading: ${passed}/${passed} browser scenarios passed. API responses are simulated.`)
} finally { await browser.close() }
