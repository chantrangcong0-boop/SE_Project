import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// Regression for a campaign created on the server whose response is lost.
// Run after an API-mode build. Every request is intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://campaign-create.invalid'
const root = '/api/v1/donations/campaigns'
const campaign = { id: 5, code: 'NEW', name: 'Quỹ mới', description: 'Bản nháp', startsOn: '2026-12-01',
  endsOn: '2026-12-31', status: 'OPEN', donationCount: 0, apartmentCount: 0, totalVndExact: '0' }
const notice = 'Chưa rõ đợt đã được tạo hay chưa. Hãy kiểm tra danh sách bên dưới trước khi gửi lại.'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
let passed = 0
try {
  for (const theme of ['light', 'dark']) {
    async function setup({ outcome = '503', saved = true, hold = false, failRead = false } = {}) {
      const page = await browser.newPage({ serviceWorkers: 'block',
        viewport: theme === 'light' ? { width: 1280, height: 900 } : { width: 375, height: 900 } })
      page.setDefaultTimeout(4000)
      await page.addInitScript(value => localStorage.setItem('an-cu-theme', value), theme)
      let releaseRead
      const readGate = new Promise(resolve => { releaseRead = resolve })
      const state = { reads: 0, writes: 0, created: false, failRead, lastInput: null }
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
          if (state.reads > 1 && hold) await readGate
          if (state.reads > 1 && state.failRead) return route.fulfill({ status: 503, json: { code: 'UNAVAILABLE' } })
          return route.fulfill({ json: state.created ? [campaign] : [] })
        }
        if (path === root && request.method() === 'POST') {
          state.writes++
          state.lastInput = request.postDataJSON()
          state.created = saved && !['400', '409'].includes(outcome)
          if (outcome === 'network') return route.abort('failed')
          if (outcome === '201') return route.fulfill({ status: 201, json: campaign })
          return route.fulfill({ status: Number(outcome), json: {
            code: outcome === '409' ? 'CAMPAIGN_CODE_EXISTS' : outcome === '400' ? 'VALIDATION_ERROR' : 'UNAVAILABLE',
            field: outcome === '400' ? 'name' : undefined,
            message: outcome === '400' ? 'Tên đợt không hợp lệ.' : 'Không thể xử lý yêu cầu.',
          } })
        }
        if (path === root + '/5/donations') return route.fulfill({ json: [] })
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
      for (const [label, value] of [['Mã đợt', 'NEW'], ['Tên đợt', 'Quỹ mới'], ['Mô tả', 'Bản nháp'],
        ['Bắt đầu', '2026-12-01'], ['Kết thúc (không bắt buộc)', '2026-12-31']]) {
        await form.getByLabel(label, { exact: true }).fill(value)
      }
      await form.getByRole('button', { name: 'Tạo đợt', exact: true }).click()
      return { page, form, state, releaseRead }
    }

    async function check(name, run) {
      await run()
      passed++
      console.log(`PASS campaign create | ${theme} | ${name}`)
    }

    for (const outcome of ['503', 'network']) {
      await check(`Saved campaign becomes visible after ${outcome}, draft is preserved`, async () => {
        const { page, form, state } = await setup({ outcome })
        try {
          await page.getByRole('rowheader', { name: 'NEW', exact: true }).waitFor()
          await form.getByText(notice, { exact: true }).waitFor()
          for (const [label, value] of [['Mã đợt', 'NEW'], ['Tên đợt', 'Quỹ mới'], ['Mô tả', 'Bản nháp'],
            ['Bắt đầu', '2026-12-01'], ['Kết thúc (không bắt buộc)', '2026-12-31']]) {
            assert.equal(await form.getByLabel(label, { exact: true }).inputValue(), value)
          }
          assert.equal(state.writes, 1)
          assert.equal(state.reads, 2)
          await page.getByRole('button', { name: 'Xem chi tiết', exact: true }).click()
          await page.getByRole('region', { name: 'NEW · Quỹ mới' }).getByText(/0 khoản · 0 căn/).waitFor()
          assert.equal(state.writes, 1)
        } finally { await page.close() }
      })
    }

    await check('Submit is disabled while reloading the list, without another POST', async () => {
      const { page, form, state, releaseRead } = await setup({ hold: true })
      try {
        await form.getByText(notice, { exact: true }).waitFor()
        await page.getByText('Đang tải…', { exact: true }).waitFor()
        assert.equal(await form.getByLabel('Mã đợt', { exact: true }).isDisabled(), true)
        assert.equal(await form.getByRole('button', { name: 'Tạo đợt', exact: true }).isDisabled(), true)
        assert.equal(state.writes, 1)
        releaseRead()
        await page.getByRole('rowheader', { name: 'NEW', exact: true }).waitFor()
        assert.equal(await form.getByRole('button', { name: 'Tạo đợt', exact: true }).isEnabled(), true)
      } finally { releaseRead(); await page.close() }
    })

    await check('An empty recovery list keeps the draft and the uncertain-outcome notice', async () => {
      const { page, form, state } = await setup({ saved: false })
      try {
        await form.getByText(notice, { exact: true }).waitFor()
        await page.getByText('Chưa có đợt đóng góp.', { exact: true }).waitFor()
        assert.equal(await form.getByLabel('Mã đợt', { exact: true }).inputValue(), 'NEW')
        assert.equal(state.reads, 2)
        assert.equal(state.writes, 1)
        assert.equal(await page.getByRole('button', { name: 'Xem chi tiết' }).count(), 0)
      } finally { await page.close() }
    })

    await check('A failed recovery read can be retried without sending the create again', async () => {
      const { page, form, state } = await setup({ failRead: true })
      try {
        await form.getByText(notice, { exact: true }).waitFor()
        const retry = page.getByRole('button', { name: 'Thử lại', exact: true })
        await retry.waitFor()
        state.failRead = false
        await retry.click()
        await page.getByRole('rowheader', { name: 'NEW', exact: true }).waitFor()
        assert.equal(await form.getByLabel('Tên đợt', { exact: true }).inputValue(), 'Quỹ mới')
        assert.equal(state.reads, 3)
        assert.equal(state.writes, 1)
      } finally { await page.close() }
    })

    for (const outcome of ['400', '409']) {
      await check(`Known rejection ${outcome} keeps existing error handling`, async () => {
        const { page, form, state } = await setup({ outcome })
        try {
          await form.getByRole('alert').first().waitFor()
          assert.equal(await form.getByText(notice, { exact: true }).count(), 0)
          assert.equal(await form.getByLabel('Tên đợt', { exact: true }).inputValue(), 'Quỹ mới')
          assert.equal(state.reads, 1)
          assert.equal(state.writes, 1)
        } finally { await page.close() }
      })
    }

    await check('A successful 201 closes the form and opens the created campaign', async () => {
      const { page, form, state } = await setup({ outcome: '201' })
      try {
        await page.getByRole('region', { name: 'NEW · Quỹ mới' }).getByText(/0 khoản · 0 căn/).waitFor()
        assert.equal(await form.count(), 0)
        assert.equal(state.writes, 1)
        assert.deepEqual(state.lastInput, { code: 'NEW', name: 'Quỹ mới', description: 'Bản nháp',
          startsOn: '2026-12-01', endsOn: '2026-12-31' })
      } finally { await page.close() }
    })
  }
  console.log(`Campaign create: ${passed}/${passed} browser scenarios passed. API responses are simulated.`)
} finally {
  await browser.close()
}
