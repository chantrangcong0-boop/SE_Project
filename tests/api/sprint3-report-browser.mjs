import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const url = new URL(process.env.AN_CU_API_URL)
assert.equal(process.env.ANCU_DISPOSABLE_DEMO, '1')
assert.ok(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname))
const credentials = {
  BQL: ['demo_bql', process.env.AN_CU_BQL_PASSWORD],
  ACCOUNTANT: ['demo_ketoan', process.env.AN_CU_ACCOUNTANT_PASSWORD],
}
assert.ok(Object.values(credentials).every(([, password]) => password), 'Thiếu mật khẩu demo trong môi trường')
const evidence = process.env.ANCU_SPRINT3_EVIDENCE
if (evidence) await mkdir(evidence, { recursive: true })

async function request(path, { token, body, status = 200 } = {}) {
  const response = await fetch(new URL('/api/v1' + path, url), {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(token && { Authorization: 'Bearer ' + token }),
      ...(body !== undefined && { 'Content-Type': 'application/json' }) },
    body: JSON.stringify(body),
  })
  assert.equal(response.status, status, path)
  return response.json()
}

async function login(role) {
  const [username, password] = credentials[role]
  const session = await request('/auth/login', { body: { username, password } })
  assert.equal(session.user.role, role)
  return session.accessToken
}

const token = await login('ACCOUNTANT')
const periods = await request('/billing/periods', { token })
const october = periods.find(({ periodCode }) => periodCode === '2026-10')
const november = periods.find(({ periodCode }) => periodCode === '2026-11')
assert.ok(october && november, 'Thiếu hai kỳ từ seed 06')
for (const { id } of [october, november]) {
  assert.deepEqual(await request('/receivables?periodId=' + id, { token }), [], 'Cần DB mới, chưa phát hành')
}

async function issue(period, feeCode) {
  const feeTypeId = period.fees.find(({ code }) => code === feeCode).id
  const body = { periodId: period.id, feeTypeId }
  const { previewKey } = await request('/receivables/preview', { token, body })
  const rows = await request('/receivables/issue', { token, body: { ...body, previewKey }, status: 201 })
  return rows.find(({ apartmentCode }) => apartmentCode === 'A101').id
}

async function collect(id, amountVndExact, paymentMethod = 'CASH') {
  return request(`/receivables/${id}/payments`, {
    token, status: 201, body: { amountVndExact, paymentMethod, clientRequestId: randomUUID() },
  })
}

const areaOctober = await issue(october, 'DEMO-AREA')
const wrong = await collect(areaOctober, '300000')
await request(`/payments/${wrong.paymentId}/void`, { token, body: { reason: 'Ghi nhầm lần thu thử' } })
await collect(areaOctober, '300000', 'TRANSFER')
await collect(await issue(october, 'DEMO-FIXED'), '120000')
await collect(await issue(november, 'DEMO-AREA'), '490000')

const reportPath = `/reports/periods/${october.id}`
assert.equal((await request(reportPath + '/export.csv', { status: 401 })).code, 'UNAUTHENTICATED')
const bql = await login('BQL')
assert.equal((await request('/apartments/999999/receivables', { token: bql, status: 404 })).code, 'APARTMENT_NOT_FOUND')
const apartments = await request('/apartments', { token: bql })
const idFor = (code) => apartments.find((apartment) => apartment.code === code).id
const expectedTotals = (amountVndExact, paidVndExact, remainingVndExact) => ({
  amountVndExact, paidVndExact, remainingVndExact,
})
const report = await request(reportPath, { token: bql })
assert.deepEqual(report.totals, expectedTotals('1047500', '420000', '627500'))
assert.deepEqual(report.counts, { UNPAID: 1, PARTIALLY_PAID: 1, PAID: 1 })
assert.equal(report.rows.length, 3)
const filtered = await request(reportPath + '?apartmentCode=a101&feeCode=DEMO-AREA&status=PARTIALLY_PAID', { token })
assert.deepEqual(filtered.totals, expectedTotals('490000', '300000', '190000'))
assert.deepEqual(filtered.rows.map((row) => row.apartmentCode), ['A101'])
const debtApi = await request(`/apartments/${idFor('A101')}/receivables`, { token: bql })
assert.ok(debtApi.rows.every((row) => row.apartmentCode === 'A101'))
assert.deepEqual(debtApi.totals, expectedTotals('1100000', '910000', '190000'))
assert.deepEqual((await request(`/apartments/${idFor('B201')}/receivables`, { token })).rows, [])
console.log('PASS TC-S3-20/21/23/24 API | MySQL totals, all states, filters, apartment scope, empty and 404')

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
const csvHeader = 'Kỳ,Căn hộ,Loại phí,Phải thu,Đã thu,Còn nợ,Trạng thái\r\n'

async function screenshot(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, name + '.png'), fullPage: true })
}

async function openReports(role, options) {
  const page = await browser.newPage(options)
  const [username, password] = credentials[role]
  await page.goto(url.origin)
  await page.getByLabel('Tài khoản').fill(username)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  const reportLink = page.getByRole('button', { name: 'Báo cáo kỳ thu', exact: true })
  await reportLink.waitFor()
  assert.equal(await page.getByRole('button', { name: 'Tài khoản', exact: true }).count(), role === 'BQL' ? 1 : 0)
  await reportLink.click()
  await page.getByLabel('Kỳ thu', { exact: true }).selectOption(String(october.id))
  return page
}

async function expectTotals(page, values) {
  const totals = page.getByLabel('Tổng tiền', { exact: true })
  for (const [index, value] of values.entries()) {
    const amount = totals.locator('dd').nth(index)
    await amount.waitFor()
    assert.equal(await amount.innerText(), value)
  }
}

async function expectCsv(page, expected) {
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Xuất CSV', exact: true }).click()
  const download = await pending
  assert.equal(download.suggestedFilename(), 'bao-cao-2026-10.csv')
  const bytes = await readFile(await download.path())
  assert.deepEqual(bytes, Buffer.from('\uFEFF' + csvHeader + expected, 'utf8'))
  if (evidence && expected) await download.saveAs(join(evidence, download.suggestedFilename()))
}

try {
  const page = await openReports('ACCOUNTANT')
  const rows = page.getByRole('table').locator('tbody tr')
  await expectTotals(page, ['1.047.500 đ', '420.000 đ', '627.500 đ'])
  assert.equal(await rows.count(), 3)
  assert.deepEqual(await page.getByLabel('Số khoản theo trạng thái').locator('dd').allTextContents(), ['1', '1', '1'])
  await page.emulateMedia({ media: 'print' })
  const borders = await rows.last().locator('td').evaluateAll(cells =>
    cells.map(cell => getComputedStyle(cell).borderBottomWidth))
  assert.deepEqual(borders, Array(7).fill('1px'))
  await page.emulateMedia({ media: 'screen' })
  await screenshot(page, 'TC-S3-20-report')

  // E-16: A4 portrait with 10 mm margins. The next filter replaces this synthetic row.
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 718, height: 1047 })
  await page.emulateMedia({ media: 'print' })
  await rows.first().evaluate(row => {
    row.cells[1].textContent = 'W'.repeat(32)
    row.cells[2].textContent = 'M'.repeat(32)
    for (const cell of row.querySelectorAll('.billing-money')) cell.textContent = '999.999.999.999.999.999 đ'
  })
  assert.ok(await page.locator('.report-table').evaluate(el =>
    el.scrollWidth <= el.parentElement.clientWidth + 1 &&
    [...el.rows[1].cells].every(cell => cell.scrollWidth <= cell.clientWidth + 1)))
  await page.emulateMedia({ media: 'screen' })
  await page.setViewportSize(viewport)
  console.log('PASS TC-S3-20 | report totals, counts and void exclusion on MySQL')

  await page.getByLabel('Trạng thái thanh toán').selectOption('PARTIALLY_PAID')
  await page.getByLabel('Căn hộ', { exact: true }).fill(' a101 ')
  await page.getByLabel('Loại phí', { exact: true }).selectOption('DEMO-AREA')
  assert.equal(await page.getByRole('button', { name: 'Xuất CSV', exact: true }).isDisabled(), true)
  const filtered = page.waitForResponse((response) => {
    const target = new URL(response.url())
    return target.pathname === '/api/v1' + reportPath && target.searchParams.has('status')
  })
  await page.getByRole('button', { name: 'Áp dụng bộ lọc' }).click()
  const response = await filtered
  assert.equal(response.status(), 200)
  assert.deepEqual(Object.fromEntries(new URL(response.url()).searchParams), {
    apartmentCode: 'a101', feeCode: 'DEMO-AREA', status: 'PARTIALLY_PAID',
  })
  await expectTotals(page, ['490.000 đ', '300.000 đ', '190.000 đ'])
  assert.equal(await rows.count(), 1)
  assert.equal(await rows.locator('td:last-child').innerText(), 'Thu một phần')
  assert.match(await page.locator('.report-print-head').textContent(), /Trạng thái: Thu một phần/)
  await expectCsv(page, '2026-10,A101,DEMO-AREA,490000,300000,190000,Thu một phần\r\n')
  await screenshot(page, 'TC-S3-21-22-filtered')

  // E-15: another session adds a fee while this report is open.
  await page.route('**/api/v1/billing/periods', async route => {
    const response = await route.fetch()
    const items = await response.json()
    const activePeriod = items.find(item => item.id === october.id)
    activePeriod.fees.push({ ...activePeriod.fees[0], id: 9999, code: 'NEW', name: 'Phí mới' })
    await route.fulfill({ response, json: items })
  }, { times: 1 })
  await page.getByRole('button', { name: 'Tải lại', exact: true }).click()
  const feeSelect = page.getByLabel('Loại phí', { exact: true })
  await feeSelect.locator('option[value="NEW"]').waitFor({ state: 'attached' })
  assert.equal(await feeSelect.inputValue(), 'DEMO-AREA')
  assert.equal(await page.getByLabel('Kỳ thu', { exact: true }).inputValue(), String(october.id))
  await expectTotals(page, ['490.000 đ', '300.000 đ', '190.000 đ'])

  await page.getByLabel('Căn hộ', { exact: true }).fill('ZZZ')
  await page.getByRole('button', { name: 'Áp dụng bộ lọc' }).click()
  await page.getByText('Không có khoản phải thu khớp bộ lọc.').waitFor()
  await expectTotals(page, ['0 đ', '0 đ', '0 đ'])
  await expectCsv(page, '')
  console.log('PASS TC-S3-21/22 | applied filters, exact downloaded bytes, header-only CSV, anonymous 401')
  await page.close()

  const mobile = await openReports('BQL', { viewport: { width: 390, height: 844 } })
  await expectTotals(mobile, ['1.047.500 đ', '420.000 đ', '627.500 đ'])
  await mobile.getByRole('button', { name: 'Dùng giao diện tối' }).click()
  assert.equal(await mobile.locator('html').getAttribute('data-theme'), 'dark')
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  await screenshot(mobile, 'TC-S3-20-mobile-dark')
  await mobile.setViewportSize({ width: 559, height: 794 }) // A5 at 96 dpi
  await mobile.emulateMedia({ media: 'print' })
  const table = mobile.locator('.report-table')
  assert.equal(await table.evaluate(el => getComputedStyle(el).display), 'table')
  assert.equal(await table.locator('thead').evaluate(el => getComputedStyle(el).clipPath), 'none')
  assert.equal(await table.locator('td').first().evaluate(el => getComputedStyle(el).display), 'table-cell')
  assert.ok(await table.evaluate(el => el.scrollWidth <= el.parentElement.clientWidth))
  await mobile.emulateMedia({ media: 'screen' })
  await mobile.setViewportSize({ width: 390, height: 844 })
  const debt = mobile.getByRole('region', { name: 'Công nợ', exact: true })
  await mobile.getByRole('button', { name: 'Căn hộ', exact: true }).click()
  await mobile.getByRole('button', { name: /Xem chi tiết căn hộ A101/i }).click()
  await expectTotals(debt, ['1.100.000 đ', '910.000 đ', '190.000 đ'])
  const debtRows = debt.getByRole('table').locator('tbody tr')
  assert.deepEqual(await debtRows.locator('td:first-child').allTextContents(), ['2026-10', '2026-10', '2026-11'])
  assert.equal(await debt.getByText('A102', { exact: true }).count(), 0)
  await screenshot(mobile, 'TC-S3-23-apartment-debt')
  // E-14: same apartment, new debt request. A filter for another code must not hide the result.
  async function quickFindA101() {
    await mobile.keyboard.press('Control+k')
    await mobile.locator('#workspace-search-input').fill('A101')
    const read = mobile.waitForResponse(res =>
      new URL(res.url()).pathname === '/api/v1/apartments/' + idFor('A101') + '/receivables')
    await mobile.locator('#workspace-search-input').press('Enter')
    assert.equal((await read).status(), 200)
    await expectTotals(debt, ['1.100.000 đ', '910.000 đ', '190.000 đ'])
  }
  await quickFindA101()
  await mobile.getByRole('button', { name: 'Quay lại danh sách' }).click()
  await mobile.locator('#apartment-code').fill('B201')
  await mobile.getByRole('button', { name: 'Tìm kiếm', exact: true }).click()
  await quickFindA101()
  await mobile.getByRole('button', { name: 'Quay lại danh sách' }).click()
  await mobile.getByRole('button', { name: /Xem chi tiết căn hộ A101/i }).click()
  await expectTotals(debt, ['1.100.000 đ', '910.000 đ', '190.000 đ'])
  await mobile.getByRole('button', { name: 'Quay lại danh sách' }).click()
  await mobile.getByRole('button', { name: /Xem chi tiết căn hộ B201/i }).click()
  await debt.getByText('Căn hộ này chưa có khoản phải thu.').waitFor()
  await expectTotals(debt, ['0 đ', '0 đ', '0 đ'])
  console.log('PASS TC-S3-23/24 | BQL, two periods, A101 only, B201 empty, missing apartment 404')

  await mobile.getByRole('button', { name: 'Báo cáo kỳ thu', exact: true }).click()
  await mobile.getByLabel('Kỳ thu', { exact: true }).selectOption(String(october.id))
  await expectTotals(mobile, ['1.047.500 đ', '420.000 đ', '627.500 đ'])
  await collect(areaOctober, '1000')
  const rejected = mobile.waitForResponse(response => new URL(response.url()).pathname === '/api/v1' + reportPath + '/export.csv')
  await mobile.getByRole('button', { name: 'Xuất CSV', exact: true }).click()
  const failure = await rejected
  assert.equal(failure.status(), 409)
  assert.equal((await failure.json()).code, 'REPORT_CHANGED')
  assert.equal(failure.headers()['content-disposition'], undefined)
  await mobile.getByRole('alert').getByText(/Số liệu báo cáo đã thay đổi/).waitFor()
  await mobile.emulateMedia({ media: 'print' })
  assert.equal(await mobile.getByRole('alert', { includeHidden: true }).isVisible(), false)
  await mobile.emulateMedia({ media: 'screen' })
  const refreshed = mobile.waitForResponse(response => new URL(response.url()).pathname === '/api/v1' + reportPath)
  await mobile.getByRole('button', { name: 'Tải lại', exact: true }).click()
  assert.equal((await refreshed).status(), 200)
  await expectTotals(mobile, ['1.047.500 đ', '421.000 đ', '626.500 đ'])
  assert.equal(await mobile.getByText(/Số liệu báo cáo đã thay đổi/).count(), 0)
  // E-08: a second collection must reach the DOM before the print dialog opens.
  await collect(areaOctober, '1000')
  await mobile.evaluate(() => {
    window.printedTotals = []
    window.print = () => window.printedTotals.push(
      [...document.querySelectorAll('.report-printable .billing-summary:first-of-type dd')].map(el => el.textContent))
  })
  const pdf = mobile.getByRole('button', { name: 'Xuất PDF' })
  await pdf.click()
  await mobile.waitForFunction(() => window.printedTotals.length === 1)
  assert.deepEqual(await mobile.evaluate(() => window.printedTotals[0]), ['1.047.500 đ', '422.000 đ', '625.500 đ'])
  await mobile.route('**/api/v1' + reportPath, route => route.abort(), { times: 1 })
  await pdf.click()
  await mobile.getByRole('alert').waitFor()
  assert.equal(await mobile.evaluate(() => window.printedTotals.length), 1)
  console.log('PASS TC-S3-22 | concurrent payment blocks stale CSV, reload displays updated totals')
} finally {
  await browser.close()
}
