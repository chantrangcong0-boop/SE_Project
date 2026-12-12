import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const url = new URL(process.env.AN_CU_API_URL)
assert.equal(process.env.ANCU_DISPOSABLE_DEMO, '1')
assert.ok(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
const evidence = process.env.ANCU_SPRINT3_EVIDENCE
if (evidence) await mkdir(evidence, { recursive: true })

async function screenshot(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, name + '.png'), fullPage: true })
}

const accounts = [
  ['demo_ketoan', 'AN_CU_ACCOUNTANT_PASSWORD'], ['demo_bql', 'AN_CU_BQL_PASSWORD'],
]

async function openA101(username, variable) {
  const page = await browser.newPage()
  await page.goto(url.origin)
  await page.getByLabel('Tài khoản').fill(username)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(process.env[variable])
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.getByRole('button', { name: 'Khoản phải thu', exact: true }).click()
  const periods = page.getByLabel('Kỳ thu', { exact: true })
  const october = periods.getByRole('option', { name: /2026-10/ })
  await periods.selectOption(await october.getAttribute('value'))
  const table = page.getByRole('region', { name: 'Bảng khoản đã phát hành' })
  const row = table.getByRole('row').filter({ hasText: 'A101' }).filter({ hasText: 'DEMO-AREA' })
  await row.getByRole('cell', { name: '490.000 đ', exact: true }).first().waitFor()
  console.log(`PASS TC-S3-01 UI | ${username} | 2026-10 / DEMO-AREA / A101 / 490000`)
  return { page, row }
}

try {
  if (process.env.ANCU_SPRINT3_UI_FLOW === '1') {
    const { page, row } = await openA101(...accounts[0])
    const record = row.getByRole('button', { name: 'Ghi thu A101 · DEMO-AREA', exact: true })
    const form = page.getByRole('dialog', { name: 'Ghi nhận thu tiền' })
    const receipt = page.getByRole('dialog', { name: 'Chi tiết biên nhận' })
    const amount = form.getByLabel('Số tiền thu (đồng)')
    const method = form.getByLabel('Phương thức thanh toán')
    const confirm = form.getByRole('button', { name: 'Xác nhận thu', exact: true })
    async function submitPayment(value) {
      await method.selectOption(value)
      const response = page.waitForResponse((res) =>
        res.request().method() === 'POST' && res.url().endsWith('/payments'))
      await confirm.click()
      const result = await response
      assert.equal(result.request().postDataJSON().paymentMethod, value)
      assert.equal(result.status(), 201)
      assert.equal((await result.json()).paymentMethod, value)
    }
    const history = page.getByRole('button', { name: /Xem biên nhận/ })
    const openHistory = row.getByRole('button', { name: 'Lịch sử A101 · DEMO-AREA', exact: true })
    await openHistory.click()
    await page.getByText('Khoản này chưa có giao dịch thanh toán.', { exact: true }).waitFor()
    await screenshot(page, '01-a101-before-payment')

    await record.click()
    await amount.fill('300000')
    await confirm.click()
    assert.equal(await method.evaluate((field) => field.validity.valueMissing), true)
    await submitPayment('CASH')
    await row.getByRole('cell', { name: '190.000 đ', exact: true }).waitFor()
    await history.first().waitFor()
    await screenshot(page, '02-a101-partial')

    await record.click()
    await amount.fill('200000')
    assert.equal(await method.inputValue(), '')
    await method.selectOption('CASH')
    await confirm.click()
    await form.getByText(/Số tiền vượt số còn nợ/).waitFor()
    assert.equal(await history.count(), 1)
    await screenshot(page, '03-a101-over-balance')
    await form.getByRole('button', { name: 'Hủy', exact: true }).click()

    await record.click()
    await amount.fill('190000')
    await submitPayment('TRANSFER')
    await row.getByRole('cell', { name: 'Đã thanh toán đủ', exact: true }).waitFor()
    await history.nth(1).waitFor()
    assert.equal(await record.count(), 0)
    await screenshot(page, '04-a101-paid')

    const receiptCodes = []
    for (const [i, remaining] of ['190.000 đ', '0 đ'].entries()) {
      await history.nth(i).click()
      const balance = receipt.getByText('Còn nợ sau lần này', { exact: true }).locator('xpath=following-sibling::dd[1]')
      await balance.getByText(remaining, { exact: true }).waitFor()
      const code = receipt.getByText('Mã biên nhận', { exact: true }).locator('xpath=following-sibling::dd[1]')
      receiptCodes.push(await code.innerText())
      await screenshot(page, `05-a101-receipt-${i + 1}`)
      await receipt.getByRole('button', { name: 'Đóng', exact: true }).click()
      await receipt.waitFor({ state: 'hidden' })
    }
    assert.notEqual(receiptCodes[0], receiptCodes[1])
    const bql = await openA101(...accounts[1])
    await bql.row.getByRole('button', { name: 'Lịch sử A101 · DEMO-AREA', exact: true }).click()
    await bql.page.getByRole('button', { name: /Xem biên nhận/ }).nth(1).waitFor()
    assert.equal(await bql.row.getByRole('button', { name: /Ghi thu/ }).count(), 0)
    await screenshot(bql.page, '06-a101-bql-read-only')
    console.log('PASS Sprint 3 Chromium | A101 partial, excess blocked, paid, two receipts, BQL read-only')
  } else {
    for (const account of accounts) {
      const { page } = await openA101(...account)
      await page.close()
    }
  }
} finally {
  await browser.close()
}
