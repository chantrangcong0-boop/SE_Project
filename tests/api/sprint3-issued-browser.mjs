import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const url = new URL(process.env.AN_CU_API_URL)
assert.equal(process.env.ANCU_DISPOSABLE_DEMO, '1')
assert.ok(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
try {
  for (const [username, variable] of [
    ['demo_ketoan', 'AN_CU_ACCOUNTANT_PASSWORD'], ['demo_bql', 'AN_CU_BQL_PASSWORD'],
  ]) {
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
    await row.getByText('490.000 đ', { exact: true }).waitFor()
    console.log(`PASS TC-S3-01 UI | ${username} | 2026-10 / DEMO-AREA / A101 / 490000`)
    await page.close()
  }
} finally {
  await browser.close()
}
