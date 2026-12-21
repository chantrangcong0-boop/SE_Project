import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// Regression for a saved campaign closure whose response is lost.
// Run after an API-mode build. All requests are intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://campaign-close-unknown.invalid'
const root = '/api/v1/donations/campaigns'
const campaign = { id: 5, code: 'QUY', name: 'Quỹ', description: null, startsOn: '2026-12-01',
  endsOn: null, status: 'OPEN', donationCount: 0, apartmentCount: 0, totalVndExact: '0' }
const notice = 'Chưa rõ kết quả yêu cầu kết thúc đợt. Hãy kiểm tra trạng thái mới trước khi thử lại.'
const closed = 'Đợt đóng góp đã kết thúc, không thể ghi nhận thêm.'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
let passed = 0
try {
  for (const theme of ['light', 'dark']) {
    async function setup({ outcome = '503', saved = true, holdRead = null, failRead = null } = {}) {
      const page = await browser.newPage({ serviceWorkers: 'block',
        viewport: theme === 'light' ? { width: 1280, height: 900 } : { width: 375, height: 900 } })
      page.setDefaultTimeout(4000)
      await page.addInitScript(value => localStorage.setItem('an-cu-theme', value), theme)
      const gate = Promise.withResolvers()
      const state = { outcome, saved, failRead, status: 'OPEN', posts: 0, reads: 0, donationReads: 0 }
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
        if (path === root || path === root + '/5/donations') {
          const kind = path === root ? 'campaigns' : 'donations'
          if (kind === 'campaigns') state.reads++
          else state.donationReads++
          const data = kind === 'campaigns' ? [{ ...campaign, status: state.status }] : []
          if (state.posts > 0 && holdRead === kind) await gate.promise
          return route.fulfill(state.posts > 0 && state.failRead === kind
            ? { status: 503, json: { code: 'UNAVAILABLE' } } : { json: data })
        }
        if (path === root + '/5/close') {
          state.posts++
          if (state.saved) state.status = 'CLOSED'
          if (state.outcome === 'network') return route.abort('failed')
          if (state.outcome === '200') return route.fulfill({ json: { ...campaign, status: state.status } })
          return route.fulfill({ status: Number(state.outcome), json: {
            code: state.outcome === '409' ? 'CAMPAIGN_CLOSED' : 'REJECTED', message: 'Không thể kết thúc đợt.',
          } })
        }
        return route.abort()
      })
      await page.goto(origin + '/?view=donations')
      await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
      await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
      await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
      const listRow = page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'QUY', exact: true }) })
      await listRow.getByRole('button', { name: 'Xem chi tiết', exact: true }).click()
      const detail = page.getByRole('region', { name: 'QUY · Quỹ', exact: true })
      await detail.getByText('Chưa có khoản đóng góp.', { exact: true }).waitFor()
      async function close(accept = true) {
        page.once('dialog', dialog => accept ? dialog.accept() : dialog.dismiss())
        await detail.getByRole('button', { name: 'Kết thúc đợt', exact: true }).click()
      }
      return { page, detail, listRow, state, close, release: gate.resolve }
    }

    async function expectClosed({ detail, listRow, state }) {
      await detail.getByText(closed, { exact: true }).waitFor()
      await listRow.getByText('Đã kết thúc', { exact: true }).waitFor()
      assert.equal(await detail.getByRole('button', { name: 'Kết thúc đợt', exact: true }).count(), 0)
      assert.equal(await detail.getByText(notice, { exact: true }).count(), 0)
      assert.equal(state.posts, 1, 'Recovery must not send another close request')
    }

    async function check(name, options, run) {
      const context = await setup(options)
      try {
        await run(context)
        passed++
        console.log(`PASS campaign close | ${theme} | ${name}`)
      } finally { context.release(); await context.page.close() }
    }

    for (const outcome of ['503', 'network']) {
      await check(`Saved closure becomes visible after ${outcome}`, { outcome }, async context => {
        await context.close()
        await expectClosed(context)
        assert.equal(context.state.reads, 4)
        assert.equal(context.state.donationReads, 2)
      })
    }
    for (const kind of ['campaigns', 'donations']) {
      await check(`Wait for ${kind} before allowing another close`, { holdRead: kind }, async context => {
        await context.close()
        await context.detail.getByText('Đang tải chi tiết đợt đóng góp…', { exact: true }).waitFor()
        await context.detail.getByText(notice, { exact: true }).waitFor()
        assert.equal(await context.detail.getByRole('button', { name: 'Kết thúc đợt', exact: true }).count(), 0)
        assert.equal(await context.detail.getByRole('button', { name: 'Tải lại', exact: true }).isDisabled(), true)
        assert.equal(context.state.posts, 1)
        context.release()
        await expectClosed(context)
      })
      await check(`Failed ${kind} recovery can retry only the reads`, { failRead: kind }, async context => {
        await context.close()
        await context.detail.getByRole('alert').waitFor()
        await context.detail.getByText(notice, { exact: true }).waitFor()
        assert.equal(await context.detail.getByRole('button', { name: 'Kết thúc đợt', exact: true }).count(), 0)
        context.state.failRead = null
        await context.detail.getByRole('button', { name: 'Thử lại', exact: true }).click()
        await expectClosed(context)
      })
    }
    await check('An unchanged OPEN status is not reported as a saved closure', { saved: false }, async context => {
      await context.close()
      await context.detail.getByText(notice, { exact: true }).waitFor()
      await context.detail.getByText('Chưa có khoản đóng góp.', { exact: true }).waitFor()
      await context.listRow.getByText('Đang mở', { exact: true }).waitFor()
      assert.equal(await context.detail.getByText(closed, { exact: true }).count(), 0)
      assert.equal(context.state.posts, 1)
      context.state.saved = true
      context.state.outcome = '200'
      await context.close()
      await context.detail.getByText(closed, { exact: true }).waitFor()
      await context.listRow.getByText('Đã kết thúc', { exact: true }).waitFor()
      assert.equal(await context.detail.getByText(notice, { exact: true }).count(), 0)
      assert.equal(context.state.posts, 2, 'Only an explicit user retry sends another POST')
    })
    for (const outcome of ['400', '403']) {
      await check(`Known rejection ${outcome} keeps existing error handling`, { outcome, saved: false }, async context => {
        await context.close()
        await context.detail.getByRole('alert').waitFor()
        assert.equal(await context.detail.getByText(notice, { exact: true }).count(), 0)
        assert.equal(await context.detail.getByRole('button', { name: 'Kết thúc đợt', exact: true }).isEnabled(), true)
        assert.equal(context.state.reads, 2)
        assert.equal(context.state.posts, 1)
      })
    }
    for (const outcome of ['200', '409']) {
      await check(`Outcome ${outcome} refreshes an already closed campaign`, { outcome }, async context => {
        await context.close()
        await expectClosed(context)
      })
    }
    await check('Canceling confirmation sends no close request', {}, async context => {
      await context.close(false)
      assert.equal(context.state.posts, 0)
      assert.equal(context.state.reads, 2)
      await context.listRow.getByText('Đang mở', { exact: true }).waitFor()
    })
  }
  console.log(`Campaign close: ${passed}/${passed} browser scenarios passed. API responses are simulated.`)
} finally { await browser.close() }
