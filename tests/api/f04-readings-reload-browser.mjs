import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// CX-17-01. Run from the repository root after building the frontend in API mode.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const origin = 'https://readings.invalid'
const dist = process.argv[2] || 'frontend/dist'
const periods = '/api/v1/billing/periods'
const apartments = [101, 102, 103]
let readings = [{ apartmentId: 101, apartmentCode: 'A101', quantity: '50.19' }]
let failReadings = false
const failedRead = Promise.withResolvers()
const saved = []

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
    if (path === periods) return route.fulfill({ json: [{
      id: 1, version: 1, scopeVersion: '1', periodCode: '2026-10',
      startsOn: '2026-10-01', endsBefore: '2026-11-01', status: 'OPEN',
      fees: [{
        id: 2, code: 'DIEN', name: 'Điện', calculationMethod: 'per_unit', active: true, issued: false,
        targets: readings.map(({ apartmentId, apartmentCode }) => ({ id: apartmentId, code: apartmentCode })),
      }],
    }] })
    if (path === periods + '/1/fees/2/readings') {
      if (route.request().method() === 'POST') {
        const { readings: changes } = route.request().postDataJSON()
        saved.push(...changes)
        readings = readings.map((row) => ({
          ...row, quantity: changes.find((change) => change.apartmentId === row.apartmentId)?.quantity ?? row.quantity,
        }))
        return route.fulfill({ json: readings })
      }
      if (failReadings) {
        await failedRead.promise
        return route.abort()
      }
      return route.fulfill({ json: readings })
    }
    if (path === '/api/v1/receivables' || path === '/api/v1/receivables/balances') return route.fulfill({ json: [] })
    if (path === '/api/v1/receivables/preview') {
      const items = readings.map(({ quantity, ...row }) => ({
        ...row, quantity: Number(quantity), amountVndExact: String(Math.round(Number(quantity) * 100)),
      }))
      return route.fulfill({ json: {
        periodId: 1, feeTypeId: 2, periodCode: '2026-10', feeCode: 'DIEN', rateDate: '2026-10-01',
        rateId: 1, calculationMethod: 'per_unit', unitPriceVnd: 100, previewKey: 'a'.repeat(64), issues: [],
        items, totalVndExact: String(items.reduce((total, item) => total + Number(item.amountVndExact), 0)),
      } })
    }
    return route.abort()
  })

  await page.goto(origin + '/?view=receivables&periodId=1&feeTypeId=2')
  await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('test-only-password')
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Chỉ số tiêu thụ trong kỳ' })
  const complete = panel.getByText('Đã đủ chỉ số cho các căn trong phạm vi.')
  const value = (code) => panel.getByLabel(`Chỉ số ${code}`, { exact: true })
  const reload = page.getByRole('button', { name: 'Tải lại', exact: true })
  await complete.waitFor()
  assert.equal(await value('A101').inputValue(), '50.19')

  // Another session expands the scope and saves new readings.
  readings = apartments.map((id, index) => ({ apartmentId: id, apartmentCode: `A${id}`, quantity: index ? '20' : '100.19' }))
  await reload.click()
  await page.getByText(/^Phạm vi 3 căn hộ/).waitFor()
  await page.getByRole('button', { name: 'Xem trước', exact: true }).click()
  await page.getByRole('heading', { name: 'Bản tính trước' }).waitFor()
  await page.getByRole('region', { name: 'Bảng tính trước' }).getByRole('cell', { name: '100,19', exact: true }).waitFor()
  await complete.waitFor()
  assert.equal(await panel.getByRole('row').count(), 4, 'Tải lại phải đọc chỉ số của cả ba căn')
  assert.equal(await value('A101').inputValue(), '100.19')

  await value('A101').fill('123,45')
  readings[0].quantity = '110.19'
  readings[1].quantity = '30'
  await reload.click()
  await panel.getByText(/Có dữ liệu mới trên máy chủ/).waitFor()
  assert.equal(await value('A101').inputValue(), '123,45')
  assert.equal(await value('A102').inputValue(), '30')
  await page.getByRole('button', { name: 'Xem trước', exact: true }).click()
  await page.getByRole('heading', { name: 'Bản tính trước' }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Phát hành khoản phải thu' }).count(), 0)

  failReadings = true
  const pendingRead = page.waitForRequest((request) => new URL(request.url()).pathname === periods + '/1/fees/2/readings')
  await reload.click()
  await pendingRead
  await panel.getByText('Đang tải…', { exact: true }).waitFor()
  assert.equal(await complete.count(), 0)
  failedRead.resolve()
  const retry = panel.getByRole('button', { name: 'Thử lại' })
  await retry.waitFor()
  assert.equal(await complete.count(), 0)
  failReadings = false
  await retry.click()
  await complete.waitFor()
  assert.equal(await value('A101').inputValue(), '123,45')
  await panel.getByRole('button', { name: 'Lưu chỉ số' }).click()
  await panel.getByText(/^Đã lưu chỉ số/).waitFor()
  assert.deepEqual(saved, [{ apartmentId: 101, quantity: '123.45' }])
  console.log('PASS F-04 | Phạm vi và chỉ số khớp bản xem trước, giữ bản nháp qua tải lại và thử lại.')
} finally {
  await browser.close()
}
