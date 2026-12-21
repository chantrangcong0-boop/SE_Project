import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// Regression for losing success confirmation when BQL resets their own password.
// Run after an API-mode build. All API responses are simulated.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://self-reset-password.invalid'
const users = '/api/v1/users'
const accounts = [
  { id: 1, username: 'demo', role: 'BQL', active: true },
  { id: 2, username: 'ketoan', role: 'ACCOUNTANT', active: true },
]
const confirmation = 'Đã đặt lại mật khẩu và thu hồi các phiên cũ. Vui lòng đăng nhập lại bằng mật khẩu mới.'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
let passed = 0
try {
  for (const theme of ['light', 'dark']) {
    async function setup({ hold = false, outcome = 200, revokeBeforeReply = true, target = 1 } = {}) {
      const page = await browser.newPage({ serviceWorkers: 'block',
        viewport: theme === 'light' ? { width: 1280, height: 900 } : { width: 375, height: 900 } })
      page.setDefaultTimeout(4000)
      await page.addInitScript(value => localStorage.setItem('an-cu-theme', value), theme)
      const gate = Promise.withResolvers()
      const state = { revoked: false, reads: 0, posts: 0, logouts: 0 }
      await page.route('**/*', async route => {
        const request = route.request()
        const url = new URL(request.url())
        if (url.origin !== origin) return route.abort()
        const path = url.pathname
        if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
        if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
        if (path === '/api/v1/auth/login') {
          state.revoked = false
          const { username } = request.postDataJSON()
          return route.fulfill({ json: {
            accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800,
            user: { id: username === 'demo' ? 1 : 9, username, role: 'BQL' },
          } })
        }
        if (path === '/api/v1/auth/logout') { state.logouts++; return route.fulfill({ status: 204 }) }
        if (path === users && request.method() === 'GET') {
          state.reads++
          return route.fulfill(state.revoked ? { status: 401, json: { code: 'UNAUTHENTICATED' } } : { json: accounts })
        }
        if (path === `${users}/${target}/password`) {
          state.posts++
          if (target === 1 && outcome === 200 && revokeBeforeReply) state.revoked = true
          if (hold) await gate.promise
          if (target === 1 && outcome === 200 && !revokeBeforeReply) state.revoked = true
          return route.fulfill(outcome === 200 ? { json: accounts.find(row => row.id === target) }
            : { status: outcome, json: { code: outcome === 400 ? 'VALIDATION_ERROR' : 'UNAVAILABLE',
              field: outcome === 400 ? 'password' : undefined, message: 'Mật khẩu chưa hợp lệ.' } })
        }
        if (path === '/api/v1/donations/campaigns') return route.fulfill(state.revoked
          ? { status: 401, json: { code: 'UNAUTHENTICATED' } } : { json: [] })
        return route.abort()
      })
      async function login(username = 'demo') {
        await page.getByLabel('Tài khoản', { exact: true }).fill(username)
        await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
        await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
        await page.getByLabel(`Tài khoản ${username}`, { exact: true }).waitFor()
      }
      await page.goto(origin + '/?view=accounts')
      await login()
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
      await page.locator(`#reset-account-${target}`).click()
      const form = page.getByRole('form', { name: `Đặt lại mật khẩu · ${target === 1 ? 'demo' : 'ketoan'}`, exact: true })
      const password = randomBytes(18).toString('hex')
      await form.getByLabel('Mật khẩu tạm thời', { exact: true }).fill(password)
      const submitted = page.waitForRequest(origin + `${users}/${target}/password`)
      await form.getByRole('button', { name: 'Đặt lại mật khẩu', exact: true }).click()
      await submitted
      return { page, state, form, password, login, release: gate.resolve }
    }

    async function success({ page, state }) {
      await page.getByRole('heading', { name: 'Đăng nhập vào An Cư', exact: true }).waitFor()
      await page.getByRole('status').filter({ hasText: confirmation }).waitFor()
      assert.equal(state.reads, 1, 'Do not reload accounts with the revoked session')
      assert.equal(state.posts, 1)
      assert.equal(state.logouts, 0)
    }

    async function check(name, options, run) {
      const context = await setup(options)
      try {
        await run(context)
        passed++
        console.log(`PASS self password reset | ${theme} | ${name}`)
      } finally { context.release(); await context.page.close() }
    }

    await check('Success goes directly to login with reset confirmation', {}, success)
    await check('Success survives navigation away before the response', { hold: true, revokeBeforeReply: false }, async context => {
      await context.page.getByRole('button', { name: 'Quỹ đóng góp', exact: true }).click()
      await context.page.getByText('Chưa có đợt đóng góp.', { exact: true }).waitFor()
      context.release()
      await success(context)
    })
    await check('Success replaces the expiry notice from a concurrent 401', { hold: true }, async context => {
      await context.page.getByRole('button', { name: 'Quỹ đóng góp', exact: true }).click()
      await context.page.getByRole('status').filter({ hasText: /hết hạn/ }).waitFor()
      context.release()
      await success(context)
    })
    for (const username of ['demo', 'other']) {
      await check(`A late success preserves a newer login as ${username}`, { hold: true }, async context => {
        await context.page.getByRole('button', { name: 'Quỹ đóng góp', exact: true }).click()
        await context.page.getByRole('status').filter({ hasText: /hết hạn/ }).waitFor()
        await context.login(username)
        const response = context.page.waitForResponse(origin + `${users}/1/password`)
        context.release()
        await response
        // This read completes after the old reset response and proves the new session remains usable.
        await context.page.getByRole('button', { name: 'Quỹ đóng góp', exact: true }).click()
        await context.page.getByText('Chưa có đợt đóng góp.', { exact: true }).waitFor()
        await context.page.getByLabel(`Tài khoản ${username}`, { exact: true }).waitFor()
        assert.equal(await context.page.getByText(confirmation, { exact: true }).count(), 0)
        assert.equal(context.state.logouts, 0)
      })
    }
    for (const outcome of [400, 503]) {
      await check(`Rejected or uncertain outcome ${outcome} does not claim success`, { outcome }, async context => {
        await context.form.getByRole('alert').first().waitFor()
        assert.equal(await context.form.getByLabel('Mật khẩu tạm thời', { exact: true }).inputValue(), context.password)
        assert.equal(await context.form.getByRole('button', { name: 'Đặt lại mật khẩu', exact: true }).isEnabled(), true)
        await context.page.getByLabel('Tài khoản demo', { exact: true }).waitFor()
        assert.equal(await context.page.getByText(confirmation, { exact: true }).count(), 0)
        assert.equal(context.state.reads, 1)
        assert.equal(context.state.logouts, 0)
      })
    }
    await check('Resetting another account keeps the current session and refreshes the list', { target: 2 }, async context => {
      await context.page.getByRole('status').filter({ hasText: 'Đã đặt lại mật khẩu và thu hồi các phiên cũ.' }).waitFor()
      await context.page.getByRole('rowheader').filter({ hasText: 'ketoan' }).waitFor()
      assert.equal(await context.form.count(), 0)
      await context.page.getByLabel('Tài khoản demo', { exact: true }).waitFor()
      assert.equal(context.state.reads, 2)
      assert.equal(context.state.logouts, 0)
    })
  }
  console.log(`Self password reset: ${passed}/${passed} browser scenarios passed. API responses are simulated.`)
} finally { await browser.close() }
