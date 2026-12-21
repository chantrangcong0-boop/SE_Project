import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// E-12 / CX-3-01. Run after an API-mode build. Every request is intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://e12-donations.invalid'
const root = '/api/v1/donations/campaigns'
const campaign = { id: 5, code: 'QUY', name: 'Quỹ', description: null, startsOn: '2026-12-01',
  endsOn: null, status: 'OPEN', donationCount: 1, apartmentCount: 1, totalVndExact: '500000' }
const donation = { id: 9, campaignId: 5, apartmentId: 101, apartmentCode: 'A101', amountVndExact: '500000',
  paymentMethod: 'CASH', contributorName: null, note: null, recordedAt: '2026-12-12T01:00:00Z' }
const money = value => new Intl.NumberFormat('vi-VN').format(BigInt(value)) + ' đ'
const deferred = () => {
  let resolve
  const promise = new Promise(done => { resolve = done })
  return { promise, resolve }
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
let passed = 0
try {
  for (const theme of ['light', 'dark']) {
    async function setup({ role = 'ACCOUNTANT', current = campaign, rows = [donation], switching = false } = {}) {
      const page = await browser.newPage({ serviceWorkers: 'block',
        viewport: theme === 'light' ? { width: 1280, height: 900 } : { width: switching ? 375 : 390, height: 844 } })
      await page.addInitScript(value => localStorage.setItem('an-cu-theme', value), theme)
      page.setDefaultTimeout(5000)
      const state = { current, rows, campaignReads: 0, donationReads: 0, writes: 0,
        failCampaigns: false, failDonations: false, campaignGate: null, donationGate: null, writeCode: null }
      await page.route('**/*', async route => {
        const url = new URL(route.request().url())
        if (url.origin !== origin) return route.abort()
        const path = url.pathname
        if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
        if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
        if (path === '/api/v1/auth/login') return route.fulfill({ json: {
          accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800,
          user: { id: 1, username: 'demo', role },
        } })
        if (path === root) {
          const initial = ++state.campaignReads === 1
          const response = initial ? [campaign] : state.current ? [state.current] : []
          if (switching) response.push({ ...campaign, id: 6, code: 'KHAC', name: 'Khác',
            donationCount: 0, apartmentCount: 0, totalVndExact: '0' })
          if (!initial) await state.campaignGate?.promise
          return route.fulfill(!initial && state.failCampaigns
            ? { status: 503, json: { code: 'UNAVAILABLE' } } : { json: response })
        }
        if (path === `${root}/6/donations`) return route.fulfill({ json: [] })
        if (path === `${root}/5/donations`) {
          if (route.request().method() === 'POST') {
            state.writes++
            await state.writeGate?.promise
            if (state.writeCode === 'LOST_RESPONSE') {
              const saved = { ...donation, ...route.request().postDataJSON(), id: 20 }
              state.rows = [...state.rows, saved]
              state.savedRequestId = saved.clientRequestId
              return route.fulfill({ status: 503, json: { code: 'UNAVAILABLE' } })
            }
            if (state.savedRequestId) assert.equal(route.request().postDataJSON().clientRequestId, state.savedRequestId)
            if (state.writeCode) return route.fulfill({ status: 409, json: { code: state.writeCode,
              message: state.writeCode === 'CAMPAIGN_CLOSED' ? 'Đợt đã kết thúc.' : 'Đã ghi nhận.' } })
            const saved = { ...donation, ...route.request().postDataJSON(), id: 20 }
            state.rows = [...state.rows, saved]
            return route.fulfill({ status: 201, json: saved })
          }
          state.donationReads++
          const response = state.rows
          await state.donationGate?.promise
          return route.fulfill(state.failDonations
            ? { status: 503, json: { code: 'UNAVAILABLE' } } : { json: response })
        }
        if (path === `${root}/5/close`) {
          state.current = { ...state.current, status: 'CLOSED' }
          return route.fulfill({ json: state.current })
        }
        if (path === '/api/v1/apartments') return route.fulfill({ json: [{ id: 101, code: 'A101' }] })
        return route.abort()
      })
      await page.goto(origin + '/?view=donations')
      await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
      await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
      await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
      const row = code => page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: code, exact: true }) })
      const select = code => row(code).getByRole('button', { name: 'Xem chi tiết' }).click()
      await select('QUY')
      const detail = page.getByRole('region', { name: 'QUY · Quỹ' })
      const form = detail.getByRole('form', { name: 'Ghi nhận đóng góp' })
      return { page, state, detail, form, select, row }
    }

    async function check(name, run) {
      await run()
      console.log(`PASS E-12 | ${theme} | ${name}`)
      passed++
    }

    await check('Summary matches displayed rows with exact large amounts and distinct apartments', async () => {
      const rows = [donation, { ...donation, id: 10, amountVndExact: '9007199254740993' },
        { ...donation, id: 11, apartmentId: 102, apartmentCode: 'A102', amountVndExact: '100000' }]
      const { page, detail } = await setup({ rows })
      try {
        await detail.getByRole('rowheader', { name: 'A102', exact: true }).waitFor()
        assert.match(await detail.innerText(), /3 khoản · 2 căn/)
        assert.ok((await detail.innerText()).includes(money('9007199255340993')))
      } finally { await page.close() }
    })

    await check('Opening a closed campaign refreshes status before allowing entry', async () => {
      const { page, state, detail, form } = await setup({ current: { ...campaign, status: 'CLOSED' } })
      try {
        await detail.getByText('Đợt đóng góp đã kết thúc, không thể ghi nhận thêm.').waitFor()
        assert.equal(await form.count(), 0)
        assert.equal(state.campaignReads, 2)
        assert.equal(state.writes, 0)
      } finally { await page.close() }
    })

    for (const slow of ['campaignGate', 'donationGate']) {
      await check(`Refresh waits for ${slow}, blocks entry, keeps draft and retries failed reads`, async () => {
        const { page, state, detail, form } = await setup()
        try {
          await form.getByLabel('Số tiền (đồng)').fill('123456')
          state[slow] = deferred()
          state.rows = []
          await detail.getByRole('button', { name: 'Tải lại', exact: true }).click()
          await detail.getByText('Đang tải chi tiết đợt đóng góp…').waitFor()
          assert.equal(await form.getByRole('button', { name: 'Ghi nhận', exact: true }).isDisabled(), true)
          assert.equal(await detail.getByRole('table').count(), 0)
          state[slow].resolve()
          state[slow] = null
          await detail.getByText('Chưa có khoản đóng góp.', { exact: true }).waitFor()
          assert.match(await detail.innerText(), /0 khoản · 0 căn · 0 đ/)
          assert.equal(await form.getByLabel('Số tiền (đồng)').inputValue(), '123456')
          state.failCampaigns = slow === 'campaignGate'
          state.failDonations = slow === 'donationGate'
          await detail.getByRole('button', { name: 'Tải lại', exact: true }).click()
          await detail.getByRole('alert').waitFor()
          assert.equal(await form.getByRole('button', { name: 'Ghi nhận', exact: true }).isDisabled(), true)
          state.failCampaigns = state.failDonations = false
          await detail.getByRole('button', { name: 'Thử lại', exact: true }).click()
          await detail.getByText('Chưa có khoản đóng góp.', { exact: true }).waitFor()
          assert.equal(await form.getByRole('button', { name: 'Ghi nhận', exact: true }).isEnabled(), true)
        } finally { state[slow]?.resolve(); await page.close() }
      })
    }

    for (const code of [null, 'DUPLICATE_REQUEST', 'CAMPAIGN_CLOSED']) {
      await check(`After record outcome ${code ?? '201'}, refresh both status and displayed totals`, async () => {
        const { page, state, detail, form } = await setup()
        try {
          await form.getByLabel('Số tiền (đồng)').fill('100000')
          state.writeCode = code
          if (code === 'CAMPAIGN_CLOSED') state.current = { ...campaign, status: 'CLOSED' }
          await form.getByRole('button', { name: 'Ghi nhận', exact: true }).click()
          if (code === 'CAMPAIGN_CLOSED') {
            await detail.getByText('Đợt đóng góp đã kết thúc, không thể ghi nhận thêm.').waitFor()
            assert.equal(await form.count(), 0)
          } else {
            await detail.getByText(new RegExp(`${code ? 1 : 2} khoản · 1 căn`)).waitFor()
            if (code) await detail.getByText('Khoản này đã được ghi nhận ở lần gửi trước, không ghi thêm.').waitFor()
            assert.ok((await detail.innerText()).includes(money(code ? '500000' : '600000')))
          }
          assert.equal(state.writes, 1)
          assert.equal(state.donationReads, 2)
          assert.ok(state.campaignReads >= 3)
        } finally { await page.close() }
      })
    }

    await check('BQL sees fresh closed status after closing a campaign', async () => {
      const { page, detail, form } = await setup({ role: 'BQL' })
      try {
        assert.equal(await form.count(), 0)
        page.once('dialog', dialog => dialog.accept())
        await detail.getByRole('button', { name: 'Kết thúc đợt', exact: true }).click()
        await detail.getByText('Đợt đóng góp đã kết thúc, không thể ghi nhận thêm.').waitFor()
        assert.equal(await detail.getByRole('button', { name: 'Kết thúc đợt', exact: true }).count(), 0)
      } finally { await page.close() }
    })

    await check('Unknown send refreshes totals while preserving input, notice and request id on retry', async () => {
      const { page, state, detail, form } = await setup()
      try {
        await form.getByLabel('Số tiền (đồng)').fill('100000')
        state.writeCode = 'LOST_RESPONSE'
        await form.getByRole('button', { name: 'Ghi nhận', exact: true }).click()
        await detail.getByText(/2 khoản · 1 căn/).waitFor()
        await form.getByText(/Chưa rõ đã ghi được chưa/).waitFor()
        assert.equal(await form.getByLabel('Số tiền (đồng)').inputValue(), '100000')
        state.writeCode = 'DUPLICATE_REQUEST'
        await form.getByRole('button', { name: 'Ghi nhận', exact: true }).click()
        await form.getByText('Khoản này đã được ghi nhận ở lần gửi trước, không ghi thêm.').waitFor()
        await detail.getByText(/2 khoản · 1 căn/).waitFor()
        assert.equal(state.writes, 2)
        assert.equal(state.rows.length, 2)
      } finally { await page.close() }
    })

    async function leaveDuringWrite({ page, state, form, select }) {
      state.writeGate = deferred()
      await form.getByLabel('Số tiền (đồng)').fill('200000')
      const sent = page.waitForRequest(request => request.method() === 'POST' && request.url() === origin + root + '/5/donations')
      await form.getByRole('button', { name: 'Ghi nhận', exact: true }).click()
      await sent
      await select('KHAC')
      const other = page.getByRole('region', { name: 'KHAC · Khác' })
      await other.getByLabel('Số tiền (đồng)').fill('123456')
      return other
    }

    for (const outcome of ['201', 'LOST_RESPONSE', 'READ_ERROR']) {
      await check(`Returning to a campaign during a write waits for fresh donations (${outcome})`, async () => {
        const context = await setup({ switching: true })
        const { page, state, detail, form, select, row } = context
        try {
          await leaveDuringWrite(context)
          await select('QUY')
          await detail.waitFor()
          // Wait for the returning view to show either the pending write or the stale editable form.
          const amount = form.getByLabel('Số tiền (đồng)')
          await detail.getByText(/Đang ghi nhận đóng góp/).or(amount).first().waitFor()
          const canResubmit = await amount.isVisible() && await amount.isEnabled()
          if (outcome === 'LOST_RESPONSE') state.writeCode = outcome
          state.failDonations = outcome === 'READ_ERROR'
          state.current = { ...campaign, donationCount: 2, totalVndExact: '700000' }
          state.writeGate.resolve()
          if (state.failDonations) {
            const retry = detail.getByRole('button', { name: 'Thử lại' })
            await retry.waitFor()
            assert.ok(!await amount.isVisible() || await amount.isDisabled())
            state.failDonations = false
            await retry.click()
          }
          await detail.getByText(/2 khoản · 1 căn · 700\.000 đ/).waitFor()
          await row('QUY').getByRole('cell', { name: money('700000'), exact: true }).waitFor()
          assert.equal(canResubmit, false, 'Cannot re-enter the same payment while the first write is pending')
          await amount.waitFor()
          assert.equal(await amount.isEnabled(), true)
          assert.equal(await detail.getByRole('cell', { name: money('200000'), exact: true }).count(), 1)
          assert.equal(state.writes, 1)
          assert.equal(state.rows.length, 2)
          if (outcome === 'LOST_RESPONSE') {
            const notice = detail.getByText(/Chưa rõ đã ghi được chưa/)
            await notice.waitFor()
            state.writeCode = 'DUPLICATE_REQUEST'
            await amount.fill('200000')
            await form.getByRole('button', { name: 'Ghi nhận', exact: true }).click()
            await form.getByText(/Khoản này đã được ghi nhận ở lần gửi trước/).waitFor()
            await detail.getByText(/2 khoản · 1 căn · 700\.000 đ/).waitFor()
            assert.equal(await notice.count(), 0)
            assert.equal(state.writes, 2)
            assert.equal(state.rows.length, 2)
          }
        } finally { state.writeGate?.resolve(); await page.close() }
      })
    }

    await check('A late donation updates its own row without replacing another campaign or draft', async () => {
      const context = await setup({ switching: true })
      const { state, page, row, detail } = context
      try {
        const other = await leaveDuringWrite(context)
        state.current = { ...campaign, donationCount: 2, totalVndExact: '700000' }
        state.writeGate.resolve()
        await row('QUY').getByRole('cell', { name: money('700000'), exact: true }).waitFor()
        assert.equal(await detail.count(), 0)
        assert.equal(await other.getByLabel('Số tiền (đồng)').inputValue(), '123456')
        assert.match(await other.innerText(), /0 khoản · 0 căn · 0 đ/)
        assert.equal(state.writes, 1)
      } finally { state.writeGate?.resolve(); await page.close() }
    })

    await check('Missing fresh campaign fails closed and can be retried', async () => {
      const { page, state, detail, form } = await setup({ current: null })
      try {
        await detail.getByRole('alert').filter({ hasText: 'Không tìm thấy đợt đóng góp.' }).waitFor()
        assert.equal(await form.count(), 0)
        assert.equal(await detail.getByRole('table').count(), 0)
        state.current = { ...campaign, status: 'CLOSED' }
        await detail.getByRole('button', { name: 'Thử lại', exact: true }).click()
        await detail.getByText('Đợt đóng góp đã kết thúc, không thể ghi nhận thêm.').waitFor()
        assert.equal(await form.count(), 0)
      } finally { await page.close() }
    })
  }
  console.log(`E-12: ${passed}/${passed} browser scenarios passed. API responses are simulated.`)
} finally {
  await browser.close()
}
