import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// D-14 (V7-02). Run from the repo root after an API-mode build. All requests are intercepted.
// At 1280, 1024 and 768 px no word in the issued-receivables or periods table may be split across lines;
// a table that does not fit scrolls inside its own region instead of squeezing its columns.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://tables.invalid'
const evidence = process.env.ANCU_D14_EVIDENCE
const apartments = Array.from({ length: 20 }, (_, index) => ({ id: 101 + index, code: `A${101 + index}` }))
const fee = (id, code, name, calculationMethod) => ({ id, code, name, calculationMethod, active: true, version: 0 })
const fees = [fee(1, 'DEMO-AREA', 'Phí quản lý theo diện tích', 'per_m2'), fee(2, 'DIEN-NUOC', 'Điện nước', 'per_unit'),
  fee(3, 'GUI-XE-MAY', 'Gửi xe máy', 'per_motor')]
const periods = ['2026-10', '2026-11', '2026-12'].map((periodCode, index) => ({
  id: index + 1, periodCode, startsOn: `${periodCode}-01`,
  endsBefore: index === 2 ? '2027-01-01' : `2026-${String(11 + index).padStart(2, '0')}-01`,
  status: 'OPEN', version: 0, scopeVersion: '00000000-0000-0000-0000-00000000000' + index,
  fees: fees.map(({ version: _version, ...item }) => ({ ...item, issued: index === 0, targets: apartments })),
}))
const issued = apartments.flatMap((apartment, index) => fees.map((item) => ({
  id: index * 10 + item.id, periodId: 1, periodCode: '2026-10', feeTypeId: item.id, feeCode: item.code,
  calculationMethod: item.calculationMethod, rateId: item.id, unitPriceVnd: 7000, apartmentId: apartment.id,
  apartmentCode: apartment.code, areaM2: 70.5, quantity: item.calculationMethod === 'per_m2' ? null : 12,
  amountVndExact: '1234567890', status: 'ISSUED', issuedAt: '2026-10-01T01:00:00Z', issuedBy: 1,
})))
const balances = issued.map((row) => ({
  receivableId: row.id, periodId: 1, periodCode: '2026-10', feeTypeId: row.feeTypeId, feeCode: row.feeCode,
  apartmentId: row.apartmentId, apartmentCode: row.apartmentCode, receivableAmountVndExact: '1234567890',
  paidVndExact: '234567890', remainingVndExact: '1000000000', paymentStatus: 'PARTIALLY_PAID',
}))

// Every word (text between spaces) must sit on one line; tables must scroll inside their own region.
async function checkTable(page, name, width) {
  const region = page.getByRole('region', { name })
  await region.locator('tbody tr').first().waitFor()
  const result = await region.evaluate((element) => {
    const broken = []
    const walker = document.createTreeWalker(element.querySelector('table'), NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement.closest('details:not([open]) > :not(summary)')) continue
      for (const match of node.data.matchAll(/\S+/g)) {
        const range = document.createRange()
        range.setStart(node, match.index)
        range.setEnd(node, match.index + match[0].length)
        const lines = new Set([...range.getClientRects()].filter((rect) => rect.width > 0).map((rect) => Math.round(rect.top)))
        if (lines.size > 1) broken.push(match[0])
      }
    }
    const rows = [...element.querySelectorAll('tbody tr')].map((row) => row.getBoundingClientRect().height)
    return { broken: [...new Set(broken)], tallest: Math.round(Math.max(...rows)),
      pageOverflow: document.documentElement.scrollWidth - window.innerWidth }
  })
  assert.deepEqual(result.broken, [], `${name} ${width}px: từ bị bẻ giữa chừng`)
  assert.ok(result.pageOverflow <= 0, `${name} ${width}px: cả trang bị tràn ngang ${result.pageOverflow}px`)
  return result.tallest
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
try {
  for (const width of [1280, 1024, 768]) {
    const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width, height: 900 } })
    page.setDefaultTimeout(5000)
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) return route.abort()
      const path = url.pathname
      if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
      if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
      if (path === '/api/v1/auth/login') return route.fulfill({ json: {
        accessToken: 'demo-token-demo-token-demo-token-demo-token', tokenType: 'Bearer', expiresIn: 1800,
        user: { id: 1, username: 'demo', role: 'BQL' },
      } })
      if (path === '/api/v1/billing/periods') return route.fulfill({ json: periods })
      if (path === '/api/v1/billing/fees') return route.fulfill({ json: fees })
      if (path === '/api/v1/apartments') return route.fulfill({ json: apartments.map((item) => ({ ...item, areaM2: 70.5, version: 0 })) })
      if (path === '/api/v1/receivables/balances') return route.fulfill({ json: balances })
      if (path === '/api/v1/receivables') return route.fulfill({ json: issued })
      return route.abort()
    })
    await page.goto(origin + '/?view=receivables&periodId=1')
    await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
    await page.getByLabel('Mật khẩu', { exact: true }).fill('test-only-password')
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
    const receivables = await checkTable(page, 'Bảng khoản đã phát hành', width)
    const table = page.getByRole('region', { name: 'Bảng khoản đã phát hành' })
    await table.locator('summary').first().click()
    await checkTable(page, 'Bảng khoản đã phát hành', width)
    // V7-02 measured this column at 37–73 px; the opened detail must stay readable.
    const detail = await table.locator('details[open] dl').evaluate((element) => element.getBoundingClientRect().width)
    assert.ok(detail >= 240, `Chi tiết ${width}px chỉ rộng ${detail}px`)
    await table.evaluate((element) => { element.scrollLeft = 0 })
    if (evidence) await page.screenshot({ path: join(evidence, `d14-khoan-phai-thu-${width}.png`) })
    await page.getByRole('button', { name: 'Kỳ thu', exact: true }).or(page.getByRole('link', { name: 'Kỳ thu', exact: true })).first().click()
    const periodRows = await checkTable(page, 'Bảng kỳ thu', width)
    if (evidence) await page.screenshot({ path: join(evidence, `d14-ky-thu-${width}.png`) })
    console.log(`PASS D-14 | ${width}px: không bẻ từ; dòng cao nhất ${receivables}px (khoản phải thu), ${periodRows}px (kỳ thu).`)
    await page.close()
  }
} finally {
  await browser.close()
}
