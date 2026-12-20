import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// E-13 (CX-3-02, CX-13-01). Run from the repo root after an API-mode build. All requests are intercepted.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://payments.invalid'
const amount = 490000
const payments = []

const paid = () => payments.filter((row) => !row.voided).reduce((sum, row) => sum + Number(row.paymentAmountVndExact), 0)
const totals = () => ({
  receivableAmountVndExact: String(amount), paidVndExact: String(paid()), remainingVndExact: String(amount - paid()),
  paymentStatus: paid() === 0 ? 'UNPAID' : paid() === amount ? 'PAID' : 'PARTIALLY_PAID',
})
const names = { periodId: 1, periodCode: '2026-10', feeTypeId: 2, feeCode: 'DEMO-AREA', apartmentId: 3, apartmentCode: 'A101' }

// Another session voids every payment; this page only learns of it by reading again.
function voidElsewhere() {
  for (const row of payments.filter((item) => !item.voided)) {
    Object.assign(row, { voided: true, voidedAt: '2026-12-20T03:00:00Z', voidedBy: 9, voidReason: 'Thu nhầm' })
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
try {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(5000)
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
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
    if (path === '/api/v1/receivables/balances') return route.fulfill({ json: [{ receivableId: 10, ...names, ...totals() }] })
    if (path === '/api/v1/receivables') return route.fulfill({ json: [{
      id: 10, ...names, calculationMethod: 'fixed', rateId: 4, unitPriceVnd: amount, areaM2: 70, quantity: null,
      amountVndExact: String(amount), status: 'ISSUED', issuedAt: '2026-10-01T01:00:00Z', issuedBy: 1,
    }] })
    if (path === '/api/v1/receivables/10/payments' && request.method() === 'GET') return route.fulfill({ json: payments })
    if (path === '/api/v1/receivables/10/payments') {
      const { amountVndExact, paymentMethod } = request.postDataJSON()
      const id = payments.length + 1
      const receiptCode = `PT-${id}`
      payments.push({ paymentId: id, receivableId: 10, receiptCode, paymentAmountVndExact: amountVndExact,
        paidAfterVndExact: String(paid() + Number(amountVndExact)),
        remainingAfterVndExact: String(amount - paid() - Number(amountVndExact)),
        recordedAt: '2026-12-20T02:00:00Z', recordedBy: 1, recordedByUsername: 'demo', paymentMethod, voided: false })
      return route.fulfill({ status: 201, json: {
        paymentId: id, receiptCode, paymentMethod, paymentAmountVndExact: amountVndExact, ...totals(),
      } })
    }
    return route.abort()
  })

  await page.goto(origin + '/?view=receivables&periodId=1')
  await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('test-only-password')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()

  const table = page.getByRole('region', { name: 'Bảng khoản đã phát hành' })
  const history = page.getByRole('region', { name: 'Lịch sử thanh toán' })
  const notice = page.getByRole('status').filter({ hasText: 'Còn nợ' })
  const owed = (text) => table.getByRole('cell', { name: text, exact: true }).last().waitFor()
  await table.getByRole('button', { name: 'Lịch sử A101 · DEMO-AREA' }).click()

  async function record() {
    await table.getByRole('button', { name: 'Ghi thu A101 · DEMO-AREA' }).click()
    const form = page.getByRole('dialog', { name: 'Ghi nhận thu tiền' })
    await form.getByLabel('Số tiền thu (đồng)').fill('100000')
    await form.getByLabel('Phương thức thanh toán').selectOption('CASH')
    await form.getByRole('button', { name: 'Xác nhận thu' }).click()
    await notice.filter({ hasText: '390.000' }).waitFor()
  }

  const reloads = {
    'đầu trang': page.getByRole('button', { name: 'Tải lại', exact: true }).first(),
    'trong lịch sử': history.getByRole('button', { name: 'Tải lại', exact: true }),
  }
  for (const [where, button] of Object.entries(reloads)) {
    await record()
    voidElsewhere()
    await button.click()
    await history.getByText('Đã hủy').last().waitFor()
    await owed('490.000 đ')
    assert.equal(await notice.count(), 0, `Nút Tải lại ${where} để lại thông báo còn nợ cũ`)
    console.log(`PASS E-13 | Tải lại ${where}: bảng, lịch sử và thông báo khớp nhau.`)
  }
} finally {
  await browser.close()
}
