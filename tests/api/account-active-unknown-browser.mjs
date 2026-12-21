import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { after, test } from 'node:test'

// Run after an API-mode build. All requests are intercepted, including login.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://account-active-unknown.invalid'
const users = '/api/v1/users'
const manager = { id: 1, username: 'demo', role: 'BQL' }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
after(() => browser.close())

const cases = [
  { outcome: 'network' },
  { outcome: '503' },
  { outcome: 'malformed' },
  { outcome: 'network', unchanged: true },
  { outcome: 'network', retry: true },
  { outcome: '200' },
  { outcome: '409', code: 'LAST_ACTIVE_BQL' },
  { outcome: '403', code: 'FORBIDDEN' },
  { outcome: '401', code: 'UNAUTHENTICATED' },
]

for (const [width, theme] of [[375, 'dark'], [1280, 'light']]) {
  for (const active of [true, false]) {
    const action = active ? 'Khóa' : 'Mở khóa'
    const success = active ? 'Đã khóa tài khoản và thu hồi phiên.' : 'Đã mở khóa tài khoản.'
    for (const { outcome, code, unchanged, retry } of cases) {
      if (code === 'LAST_ACTIVE_BQL' && !active) continue
      const scenario = retry ? 'slow GET, failed GET, retry' : unchanged ? 'not applied' : outcome
      test(`${action} | ${width}px ${theme} | ${scenario}`, async t => {
        const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width, height: 900 } })
        const gate = Promise.withResolvers()
        t.after(async () => {
          gate.resolve()
          await page.close()
        })
        page.setDefaultTimeout(5000)
        await page.addInitScript(value => localStorage.setItem('an-cu-theme', value), theme)
        const target = { id: 2, username: 'bql_other', role: 'BQL', active }
        const writes = []
        let reads = 0
        await page.route('**/*', async route => {
          const request = route.request()
          const { origin: host, pathname } = new URL(request.url())
          if (host !== origin) return route.abort()
          if (pathname === '/') return route.fulfill({ path: join(dist, 'index.html') })
          if (/^\/assets\/[\w.-]+$/.test(pathname)) return route.fulfill({ path: join(dist, pathname) })
          if (pathname === '/api/v1/auth/login') return route.fulfill({ json: {
            accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800, user: manager,
          } })
          if (pathname === users && request.method() === 'GET') {
            reads++
            if (retry && reads === 2) {
              await gate.promise
              return route.fulfill({ status: 503, json: { code: 'UNAVAILABLE' } })
            }
            return route.fulfill({ json: [{ ...manager, active: true }, target] })
          }
          if (pathname === users + '/2' && request.method() === 'PATCH') {
            const body = request.postDataJSON()
            writes.push(body)
            if (code) return route.fulfill({ status: Number(outcome), json: { code } })
            if (!unchanged) target.active = body.active
            if (outcome === 'network') return route.abort('failed')
            if (outcome === '503') return route.fulfill({ status: 503, json: { code: 'UNAVAILABLE' } })
            if (outcome === 'malformed') return route.fulfill({ json: { ...target, active: null } })
            return route.fulfill({ json: target })
          }
          return route.abort()
        })

        await page.goto(origin + '/?view=accounts')
        await page.getByLabel('Tài khoản', { exact: true }).fill(manager.username)
        await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
        const button = name => page.getByRole('button', { name, exact: true })
        await button('Đăng nhập').click()
        const toggle = page.locator('#toggle-account-2')
        await toggle.waitFor()
        assert.equal(await page.locator('#toggle-account-1').isDisabled(), true)
        assert.equal(await toggle.innerText(), action)
        await toggle.click()
        const dialog = page.getByRole('dialog')
        await dialog.getByRole('button', { name: 'Xác nhận' }).click()
        if (outcome === '401') {
          await button('Đăng nhập').waitFor()
        } else if (code) {
          await dialog.getByRole('alert').waitFor()
          await page.keyboard.press('Escape')
          await dialog.waitFor({ state: 'hidden' })
          assert.equal(await toggle.innerText(), action)
        } else {
          // Wait for the PATCH to settle before checking the dialog and the list.
          await page.locator('.accounts-page [role="status"], dialog [role="alert"]').first().waitFor()
          assert.equal(await dialog.count(), 0, `Stale confirmation after PATCH, automatic GETs: ${reads - 1}`)
          if (retry) {
            await page.getByText('Đang tải tài khoản…', { exact: true }).waitFor()
            assert.equal(await toggle.count(), 0)
            assert.equal(await button('Tạo tài khoản').isDisabled(), true)
            gate.resolve()
            await button('Thử lại').waitFor()
            assert.equal(await toggle.count(), 0)
            assert.equal(await button('Tạo tài khoản').isDisabled(), true)
            await button('Thử lại').click()
          }
          await toggle.waitFor()
          const row = page.getByRole('row').filter({ has: toggle })
          const expected = unchanged ? active : !active
          assert.equal(await row.locator('[data-label="Trạng thái"]').textContent(), expected ? 'Đang hoạt động' : 'Đã khóa')
          assert.equal(await toggle.innerText(), expected ? 'Khóa' : 'Mở khóa')
          assert.equal(await toggle.isEnabled(), true)
          assert.equal(await button('Tạo tài khoản').isEnabled(), true)
          if (outcome === '200') await page.getByText(success, { exact: true }).waitFor()
          else {
            await page.getByRole('status').filter({ hasText: /Chưa rõ.*khóa/ }).waitFor()
            assert.equal(await page.getByText(success, { exact: true }).count(), 0)
          }
        }
        assert.equal(reads, code ? 1 : retry ? 3 : 2)
        assert.deepEqual(writes, [{ active: !active }], 'Recovery must never resend the PATCH')
      })
    }
  }
}
