import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// E-26 (CX-4-03). Run from the repo root after an API-mode build. All requests are intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://codes.invalid'
// Both are valid codes: only the ends are trimmed, and 32 characters is the longest allowed.
const codes = ['A  101', 'W'.repeat(31) + '1']

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
try {
  for (const apartmentCode of codes) {
    const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 375, height: 800 } })
    page.setDefaultTimeout(5000)
    const names = { periodId: 1, periodCode: '2026-10', feeTypeId: 2, feeCode: 'DEMO-AREA', apartmentId: 3, apartmentCode }
    const money = { receivableAmountVndExact: '490000', paidVndExact: '100000', remainingVndExact: '390000',
      paymentStatus: 'PARTIALLY_PAID' }
    const payment = { paymentId: 1, receivableId: 10, receiptCode: 'PT-1', paymentAmountVndExact: '100000',
      paidAfterVndExact: '100000', remainingAfterVndExact: '390000', recordedAt: '2026-12-20T02:00:00Z',
      recordedBy: 1, recordedByUsername: 'demo', paymentMethod: 'CASH', voided: false }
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
      if (path === '/api/v1/receivables/balances') return route.fulfill({ json: [{ receivableId: 10, ...names, ...money }] })
      if (path === '/api/v1/receivables') return route.fulfill({ json: [{
        id: 10, ...names, calculationMethod: 'fixed', rateId: 4, unitPriceVnd: 490000, areaM2: 70, quantity: null,
        amountVndExact: '490000', status: 'ISSUED', issuedAt: '2026-10-01T01:00:00Z', issuedBy: 1,
      }] })
      if (path === '/api/v1/receivables/10/payments') return route.fulfill({ json: [payment] })
      if (path === '/api/v1/payments/1/receipt') return route.fulfill({ json: {
        ...payment, ...names, receivableAmountVndExact: '490000', note: null,
      } })
      return route.abort()
    })

    async function shownInFull(dialog, where) {
      const value = dialog.locator('dt', { hasText: /^Căn hộ$/ }).locator('+ dd')
      // innerText is what is rendered: collapsed spaces would make two different codes read the same.
      assert.equal(await value.innerText(), apartmentCode, `${where}: mã căn hiển thị khác mã thật`)
      assert.ok(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth),
        `${where}: mã căn tràn khỏi hộp`)
    }

    await page.goto(origin + '/?view=receivables&periodId=1')
    await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
    await page.getByLabel('Mật khẩu', { exact: true }).fill('test-only-password')
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
    const table = page.getByRole('region', { name: 'Bảng khoản đã phát hành' })

    await table.getByRole('button', { name: /^Ghi thu/ }).click()
    const form = page.getByRole('dialog', { name: 'Ghi nhận thu tiền' })
    await shownInFull(form, 'Hộp thu')
    await form.getByRole('button', { name: 'Hủy' }).click()

    await table.getByRole('button', { name: /^Lịch sử/ }).click()
    await page.getByRole('button', { name: 'Xem biên nhận' }).click()
    const receipt = page.getByRole('dialog', { name: 'Chi tiết biên nhận' })
    await receipt.getByText('PT-1').waitFor()
    await shownInFull(receipt, 'Phiếu')
    await page.emulateMedia({ media: 'print' })
    await shownInFull(receipt, 'Bản in')
    console.log(`PASS E-26 | ${apartmentCode} hiện đủ ở hộp thu, phiếu và bản in.`)
    await page.close()
  }
} finally {
  await browser.close()
}
