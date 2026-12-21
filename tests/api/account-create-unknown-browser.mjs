import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// Regression for a saved account creation whose response is lost. API-mode build required.
// Every request is intercepted; no real accounts are created.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://account-create-unknown.invalid'
const root = '/api/v1/users'
const account = { id: 2, username: 'ketoanmoi', role: 'ACCOUNTANT', active: true }
const notice = 'Chưa rõ tài khoản đã được tạo hay chưa. Hãy kiểm tra danh sách bên dưới trước khi gửi lại.'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
let passed = 0
try {
  for (const theme of ['light', 'dark']) {
    async function setup({ outcome = '503', saved = true, holdRead = false, failRead = false } = {}) {
      const page = await browser.newPage({ serviceWorkers: 'block',
        viewport: theme === 'light' ? { width: 1280, height: 900 } : { width: 375, height: 900 } })
      page.setDefaultTimeout(4000)
      await page.addInitScript(value => localStorage.setItem('an-cu-theme', value), theme)
      const gate = Promise.withResolvers()
      const state = { reads: 0, posts: 0, saved: false, failRead, intact: false }
      const password = randomBytes(18).toString('hex')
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
        if (path === root && request.method() === 'GET') {
          state.reads++
          if (holdRead && state.reads > 1) await gate.promise
          return route.fulfill(state.failRead && state.reads > 1
            ? { status: 503, json: { code: 'UNAVAILABLE' } } : { json: state.saved ? [account] : [] })
        }
        if (path === root && request.method() === 'POST') {
          state.posts++
          const body = request.postDataJSON()
          state.intact = body.username === account.username && body.role === account.role && body.password === password
          state.saved = saved
          if (outcome === 'network') return route.abort('failed')
          if (outcome === '201') return route.fulfill({ status: 201, json: account })
          if (outcome === 'malformed') return route.fulfill({ status: 201, json: { ...account, active: null } })
          return route.fulfill({ status: Number(outcome), json: {
            code: outcome === '409' ? 'DUPLICATE_USERNAME' : 'VALIDATION_ERROR', field: 'username', message: 'Không thể tạo tài khoản.',
          } })
        }
        return route.abort()
      })
      await page.goto(origin + '/?view=accounts')
      await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
      await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
      await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
      await page.getByText('Chưa có tài khoản.', { exact: true }).waitFor()
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
      await page.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click()
      const form = page.getByRole('form', { name: 'Tạo tài khoản', exact: true })
      await form.getByLabel('Tên đăng nhập', { exact: true }).fill(account.username)
      await form.getByLabel('Vai trò', { exact: true }).selectOption(account.role)
      await form.getByLabel('Mật khẩu tạm thời', { exact: true }).fill(password)
      await form.getByRole('button', { name: 'Lưu tài khoản', exact: true }).click()
      return { page, form, password, state, release: gate.resolve }
    }

    async function draft({ form, password }) {
      assert.equal(await form.getByLabel('Tên đăng nhập', { exact: true }).inputValue(), account.username)
      assert.equal(await form.getByLabel('Vai trò', { exact: true }).inputValue(), account.role)
      assert.equal(await form.getByLabel('Mật khẩu tạm thời', { exact: true }).inputValue(), password)
    }
    async function check(name, options, run) {
      const context = await setup(options)
      try {
        await run(context)
        assert.equal(context.state.posts, 1, 'Recovery must not resend account creation')
        assert.equal(context.state.intact, true)
        passed++
        console.log(`PASS account create | ${theme} | ${name}`)
      } finally { context.release(); await context.page.close() }
    }

    for (const outcome of ['503', 'network', 'malformed']) {
      await check(`Saved account becomes visible after ${outcome}`, { outcome }, async context => {
        await context.page.getByRole('rowheader', { name: account.username, exact: true }).waitFor()
        await context.page.getByText(notice, { exact: true }).waitFor()
        await draft(context)
        assert.equal(context.state.reads, 2)
        assert.equal(await context.page.getByText('Đã tạo tài khoản.', { exact: true }).count(), 0)
      })
    }
    await check('Slow recovery blocks fields and submit without another POST', { holdRead: true }, async context => {
      await context.page.getByText('Đang tải tài khoản…', { exact: true }).waitFor()
      await context.page.getByText(notice, { exact: true }).waitFor()
      for (const label of ['Tên đăng nhập', 'Vai trò', 'Mật khẩu tạm thời']) {
        assert.equal(await context.form.getByLabel(label, { exact: true }).isDisabled(), true)
      }
      assert.equal(await context.form.getByRole('button', { name: 'Lưu tài khoản', exact: true }).isDisabled(), true)
      await context.form.dispatchEvent('submit')
      assert.equal(context.state.posts, 1)
      context.release()
      await context.page.getByRole('rowheader', { name: account.username, exact: true }).waitFor()
      assert.equal(await context.form.getByRole('button', { name: 'Lưu tài khoản', exact: true }).isEnabled(), true)
      await draft(context)
    })
    await check('No saved account keeps the draft and uncertain notice', { saved: false }, async context => {
      await context.page.getByText(notice, { exact: true }).waitFor()
      await context.page.getByText('Chưa có tài khoản.', { exact: true }).waitFor()
      await draft(context)
      assert.equal(context.state.reads, 2)
      assert.equal(await context.page.getByText('Đã tạo tài khoản.', { exact: true }).count(), 0)
    })
    await check('Failed recovery blocks creation until a read retry succeeds', { failRead: true }, async context => {
      const retry = context.page.getByRole('button', { name: 'Thử lại', exact: true })
      await retry.waitFor()
      await context.page.getByText(notice, { exact: true }).waitFor()
      assert.equal(await context.form.getByRole('button', { name: 'Lưu tài khoản', exact: true }).isDisabled(), true)
      await context.form.dispatchEvent('submit')
      assert.equal(context.state.posts, 1)
      context.state.failRead = false
      await retry.click()
      await context.page.getByRole('rowheader', { name: account.username, exact: true }).waitFor()
      await draft(context)
      assert.equal(context.state.reads, 3)
      assert.equal(await context.form.getByRole('button', { name: 'Lưu tài khoản', exact: true }).isEnabled(), true)
    })
    for (const outcome of ['400', '403', '409']) {
      await check(`Known rejection ${outcome} preserves existing handling`, { outcome, saved: false }, async context => {
        await context.form.getByRole('alert').first().waitFor()
        assert.equal(await context.page.getByText(notice, { exact: true }).count(), 0)
        assert.equal(context.state.reads, 1)
        await draft(context)
      })
    }
    await check('Successful 201 closes the form and refreshes the list', { outcome: '201' }, async context => {
      await context.page.getByRole('rowheader', { name: account.username, exact: true }).waitFor()
      await context.page.getByText('Đã tạo tài khoản.', { exact: true }).waitFor()
      assert.equal(await context.form.count(), 0)
      assert.equal(context.state.reads, 2)
    })
  }
  console.log(`Account create: ${passed}/${passed} browser scenarios passed. API responses are simulated.`)
} finally { await browser.close() }
