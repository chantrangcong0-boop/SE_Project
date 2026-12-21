import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// F-02 (CX-8-01). Run from the repo root after an API-mode build. All requests are intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://receipts.invalid'
const names = { periodId: 1, periodCode: '2026-10', feeTypeId: 2, feeCode: 'DEMO-AREA', apartmentId: 3, apartmentCode: 'A101' }
const payment = { paymentId: 1, receivableId: 10, receiptCode: 'PT-1', paymentAmountVndExact: '100000',
  paidAfterVndExact: '100000', remainingAfterVndExact: '390000', recordedAt: '2026-12-20T02:00:00Z',
  recordedBy: 1, recordedByUsername: 'demo', paymentMethod: 'CASH', voided: false }
let readFails = false

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(5000)
  // Stands in for the print dialog: keeps what would be on paper at that moment.
  await page.addInitScript(() => {
    window.printed = []
    window.print = () => {
      window.dispatchEvent(new Event('beforeprint'))
      window.printed.push(document.querySelector('dialog[open]')?.innerText ?? '')
      window.dispatchEvent(new Event('afterprint'))
    }
  })
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    const path = url.pathname
    if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
    if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
    if (path === '/api/v1/auth/login') return route.fulfill({ json: {
      accessToken: 'demo-token-demo-token-demo-token-demo-token', tokenType: 'Bearer', expiresIn: 1800,
      user: { id: 1, username: 'demo', role: 'ACCOUNTANT' },
    } })
    if (path === '/api/v1/billing/periods') return route.fulfill({ json: [{
      id: 1, periodCode: '2026-10', startsOn: '2026-10-01', endsBefore: '2026-11-01', status: 'OPEN',
      scopeVersion: '1', version: 0, fees: [],
    }] })
    const money = { receivableAmountVndExact: '490000', paidVndExact: '100000', remainingVndExact: '390000',
      paymentStatus: 'PARTIALLY_PAID' }
    if (path === '/api/v1/receivables/balances') return route.fulfill({ json: [{ receivableId: 10, ...names, ...money }] })
    if (path === '/api/v1/receivables') return route.fulfill({ json: [{
      id: 10, ...names, calculationMethod: 'fixed', rateId: 4, unitPriceVnd: 490000, areaM2: 70, quantity: null,
      amountVndExact: '490000', status: 'ISSUED', issuedAt: '2026-10-01T01:00:00Z', issuedBy: 1,
    }] })
    if (path === '/api/v1/receivables/10/payments') return route.fulfill({ json: [payment] })
    if (path === '/api/v1/payments/1/receipt') {
      if (readFails) return route.fulfill({ status: 503, json: { code: 'UNAVAILABLE' } })
      return route.fulfill({ json: { ...payment, ...names, receivableAmountVndExact: '490000', note: null } })
    }
    return route.abort()
  })

  await page.goto(origin + '/?view=receivables&periodId=1')
  await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('test-only-password')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.getByRole('button', { name: /^Lịch sử/ }).click()
  await page.getByRole('button', { name: 'Xem biên nhận' }).click()
  const receipt = page.getByRole('dialog', { name: 'Chi tiết biên nhận' })
  await receipt.getByText('PT-1').waitFor()
  const printed = () => page.evaluate(() => window.printed)

  // Another session voids the payment while this receipt stays open.
  Object.assign(payment, { voided: true, voidedAt: '2026-12-20T03:00:00Z', voidedBy: 9, voidReason: 'Thu nhầm' })

  // The browser menu cannot wait for a read, so it must not put the old receipt on paper.
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')))
  const fromMenu = await receipt.innerText()
  assert.doesNotMatch(fromMenu, /PT-1|\d đ/, 'In từ menu vẫn ra phiếu cũ')
  assert.match(fromMenu, /Hãy dùng nút In phiếu thu/)
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  await receipt.getByText('PT-1').waitFor()

  for (const key of ['Control+p', 'Meta+p']) {
    const before = (await printed()).length
    await page.keyboard.press(key)
    await page.waitForFunction((count) => window.printed.length > count, before)
    assert.match((await printed()).at(-1), /ĐÃ HỦY[\s\S]*PT-1/, `${key} không in dấu hủy`)
  }

  await receipt.getByRole('button', { name: 'In phiếu thu' }).click()
  await page.waitForFunction(() => window.printed.length === 3)
  assert.match((await printed()).at(-1), /ĐÃ HỦY[\s\S]*PT-1/)

  readFails = true
  await page.keyboard.press('Control+p')
  await receipt.getByRole('alert').filter({ hasText: 'Chưa in' }).waitFor()
  assert.equal((await printed()).length, 3)
  console.log('PASS F-02 | Menu in không ra phiếu cũ; Ctrl+P, Cmd+P và nút in đều đọc lại trước khi in.')
} finally {
  await browser.close()
}
