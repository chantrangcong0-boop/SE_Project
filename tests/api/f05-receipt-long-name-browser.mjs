import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// F-05 (CX-18-01). Run from the repo root after an API-mode build. All requests are intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://names.invalid'
// The longest user name allowed; two accounts may differ in the last character only.
const name = 'k'.repeat(63) + '1'
const names = { periodId: 1, periodCode: '2026-10', feeTypeId: 2, feeCode: 'DEMO-AREA', apartmentId: 3, apartmentCode: 'A101' }
const payment = { paymentId: 1, receivableId: 10, receiptCode: 'PT-1', paymentAmountVndExact: '100000',
  paidAfterVndExact: '100000', remainingAfterVndExact: '390000', recordedAt: '2026-12-20T02:00:00Z',
  recordedBy: 1, recordedByUsername: name, paymentMethod: 'CASH', voided: false }

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(5000)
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
  await page.emulateMedia({ media: 'print' })

  // CSS pixel width of portrait paper, without any printer margin.
  for (const [paper, width] of [['A4', 794], ['A5', 559]]) {
    await page.setViewportSize({ width, height: 900 })
    const value = receipt.locator('dt', { hasText: /^Người ghi$/ }).locator('+ dd')
    assert.equal(await value.innerText(), name)
    const { right, clipped } = await value.evaluate((element) => ({
      right: element.getBoundingClientRect().right,
      clipped: element.closest('dialog').scrollWidth > element.closest('dialog').clientWidth,
    }))
    assert.ok(right <= width && !clipped, `${paper}: tên người ghi bị cắt (mép phải ${Math.round(right)}/${width})`)
  }
  console.log('PASS F-05 | Tên người ghi 64 ký tự hiện đủ trên A4 và A5 dọc.')
} finally {
  await browser.close()
}
