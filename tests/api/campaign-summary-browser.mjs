import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// Regression for different totals in the campaign list and selected detail.
// Run after an API-mode build. All requests are intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://campaign-summary.invalid'
const root = '/api/v1/donations/campaigns'
const campaign = { id: 5, code: 'QUY', name: 'Quỹ', description: null, startsOn: '2026-12-01',
  endsOn: null, status: 'OPEN', donationCount: 1, apartmentCount: 1, totalVndExact: '500000' }
const other = { ...campaign, id: 6, code: 'KHAC', name: 'Khác', donationCount: 0, apartmentCount: 0, totalVndExact: '0' }
const donation = { id: 9, campaignId: 5, apartmentId: 101, apartmentCode: 'A101', amountVndExact: '500000',
  paymentMethod: 'CASH', contributorName: null, note: null, recordedAt: '2026-12-12T01:00:00Z' }
const freshRows = [donation, { ...donation, id: 10, amountVndExact: '100000' }]
const money = value => new Intl.NumberFormat('vi-VN').format(BigInt(value)) + ' đ'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
let passed = 0
try {
  for (const theme of ['light', 'dark']) {
    async function setup({ rows = freshRows, metadataTotal = '600000', status = 'OPEN', hold = false, fail = false } = {}) {
      const page = await browser.newPage({ serviceWorkers: 'block',
        viewport: theme === 'light' ? { width: 1280, height: 900 } : { width: 375, height: 900 } })
      page.setDefaultTimeout(4000)
      await page.addInitScript(value => localStorage.setItem('an-cu-theme', value), theme)
      let release
      const gate = new Promise(resolve => { release = resolve })
      const state = { rows, metadataTotal, status, fail, reads: 0 }
      await page.route('**/*', async route => {
        const url = new URL(route.request().url())
        if (url.origin !== origin) return route.abort()
        const path = url.pathname
        if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
        if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
        if (path === '/api/v1/auth/login') return route.fulfill({ json: {
          accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800,
          user: { id: 1, username: 'demo', role: 'ACCOUNTANT' },
        } })
        if (path === root) return route.fulfill({ json: [++state.reads === 1 ? campaign
          : { ...campaign, totalVndExact: state.metadataTotal, status: state.status }, other] })
        if (path === root + '/5/donations') {
          const response = state.rows
          if (hold) await gate
          return route.fulfill(state.fail ? { status: 503, json: { code: 'UNAVAILABLE' } } : { json: response })
        }
        if (path === root + '/6/donations') return route.fulfill({ json: [
          { ...donation, id: 11, campaignId: 6, amountVndExact: '200000' },
        ] })
        if (path === '/api/v1/apartments') return route.fulfill({ json: [{ id: 101, code: 'A101' }] })
        return route.abort()
      })
      await page.goto(origin + '/?view=donations')
      await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
      await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(18).toString('hex'))
      await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
      const listRow = code => page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: code, exact: true }) })
      await listRow('QUY').getByRole('button', { name: 'Xem chi tiết', exact: true }).click()
      return { page, state, listRow, detail: page.getByRole('region', { name: 'QUY · Quỹ' }), release }
    }

    async function expectSync({ detail, listRow }, rows, code = 'QUY') {
      const total = rows.reduce((sum, row) => sum + BigInt(row.amountVndExact), 0n).toString()
      const apartments = new Set(rows.map(row => row.apartmentId)).size
      await detail.getByText(new RegExp(`${rows.length} khoản · ${apartments} căn`)).waitFor()
      assert.ok((await detail.innerText()).includes(money(total)))
      await listRow(code).getByRole('cell', { name: money(total), exact: true }).waitFor()
    }

    async function check(name, run) {
      await run()
      passed++
      console.log(`PASS campaign summary | ${theme} | ${name}`)
    }

    for (const [name, options] of [
      ['Opening details updates the old list total', {}],
      ['Both views follow displayed donations when metadata has a different total', { metadataTotal: '900000' }],
      ['Empty donations show zero in both views', { rows: [] }],
      ['Large amounts keep exact digits in both views', { rows: [{ ...donation, amountVndExact: '9007199254740993' }] }],
      ['Closed status is synchronized with the same campaign row', { status: 'CLOSED' }],
    ]) {
      await check(name, async () => {
        const context = await setup(options)
        try {
          await expectSync(context, context.state.rows)
          if (options.status === 'CLOSED') {
            await context.detail.getByText('Đợt đóng góp đã kết thúc, không thể ghi nhận thêm.').waitFor()
            await context.listRow('QUY').getByText('Đã kết thúc', { exact: true }).waitFor()
          }
          context.state.rows = [{ ...donation, amountVndExact: '700000' }]
          // A later list read must not replace the total calculated from displayed donations.
          context.state.metadataTotal = '999000'
          await context.detail.getByRole('button', { name: 'Tải lại', exact: true }).click()
          await expectSync(context, context.state.rows)
          assert.equal(context.state.reads, 4)
        } finally { await context.page.close() }
      })
    }

    await check('A delayed donation read does not publish metadata early', async () => {
      const context = await setup({ hold: true })
      try {
        await context.detail.getByText('Đang tải chi tiết đợt đóng góp…').waitFor()
        await context.listRow('QUY').getByRole('cell', { name: money('500000'), exact: true }).waitFor()
        assert.equal(await context.detail.getByRole('table').count(), 0)
        context.release()
        await expectSync(context, freshRows)
      } finally { context.release(); await context.page.close() }
    })

    await check('A failed read does not update the row, retry synchronizes both views', async () => {
      const context = await setup({ fail: true })
      try {
        await context.detail.getByRole('alert').waitFor()
        await context.listRow('QUY').getByRole('cell', { name: money('500000'), exact: true }).waitFor()
        context.state.fail = false
        await context.detail.getByRole('button', { name: 'Thử lại', exact: true }).click()
        await expectSync(context, freshRows)
      } finally { await context.page.close() }
    })

    await check('Switching campaigns ignores the late response of the previous detail', async () => {
      const context = await setup({ hold: true })
      try {
        await context.detail.getByText('Đang tải chi tiết đợt đóng góp…').waitFor()
        await context.listRow('KHAC').getByRole('button', { name: 'Xem chi tiết', exact: true }).click()
        const next = { ...context, detail: context.page.getByRole('region', { name: 'KHAC · Khác' }) }
        const rows = [{ ...donation, campaignId: 6, amountVndExact: '200000' }]
        await expectSync(next, rows, 'KHAC')
        const completed = context.page.waitForEvent('requestfinished', { predicate: request => request.url().endsWith('/5/donations') })
          .catch(() => null) // The browser may already have aborted the previous request.
        context.release()
        await completed
        await expectSync(next, rows, 'KHAC')
        assert.equal(await context.detail.count(), 0)
      } finally { context.release(); await context.page.close() }
    })
  }
  console.log(`Campaign summary: ${passed}/${passed} browser scenarios passed. API responses are simulated.`)
} finally {
  await browser.close()
}
