import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE || 'playwright',
)

const url = new URL(process.env.AN_CU_API_URL)

assert.equal(process.env.ANCU_DISPOSABLE_DEMO, '1')
assert.ok(
  url.protocol === 'http:' &&
  ['127.0.0.1', 'localhost'].includes(url.hostname),
)

const evidence = process.env.ANCU_HT305_EVIDENCE

assert.ok(evidence, 'Missing HT3.05 evidence directory')

await mkdir(evidence, { recursive: true })

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE,
})

const button = (page, name) =>
  page.getByRole('button', { name, exact: true })

async function capture(page, name) {
  await page.screenshot({
    path: join(evidence, name + '.png'),
    animations: 'disabled',
    fullPage: true,
  })
}

async function signIn(username, password) {
  assert.ok(password, 'Missing demo account password')

  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  })

  page.setDefaultTimeout(10000)

  await page.goto(url.origin)

  await page.getByLabel('Tài khoản').fill(username)

  await page.getByLabel('Mật khẩu', {
    exact: true,
  }).fill(password)

  await button(page, 'Đăng nhập').click()

  await button(page, 'Căn hộ').waitFor()

  return page
}

async function openA101(page) {
  await button(page, 'Căn hộ').click()

  await button(
    page,
    'Xem chi tiết căn hộ A101',
  ).click()

  await page.getByRole('heading', {
    name: 'Danh sách cư dân',
    exact: true,
  }).waitFor()

  return page.locator('.residents-card')
}

function residentRow(page, name) {
  return page.locator('.resident-row').filter({
    has: page.getByText(name, { exact: true }),
  })
}

async function submit(page, method, expectedStatus) {
  const response = page.waitForResponse((res) => {
    const path = new URL(res.url()).pathname

    return res.request().method() === method &&
      (
        /^\/api\/v1\/apartments\/\d+\/residents$/.test(path) ||
        /^\/api\/v1\/residents\/\d+(\/move-out)?$/.test(path)
      )
  })

  await button(page, 'Xác nhận').click()

  const result = await response

  assert.equal(result.status(), expectedStatus)

  return result.json()
}

try {
  const bql = await signIn(
    'demo_bql',
    process.env.AN_CU_BQL_PASSWORD,
  )

  const card = await openA101(bql)

  await button(card, '+ Thêm cư dân').waitFor()

  await card.getByText('Chủ hộ', {
    exact: true,
  }).waitFor()

  // Evidence 01: BQL resident list and household head.
  await capture(bql, 'HT305-01-a101-residents')

  await button(card, '+ Thêm cư dân').click()

  const form = card.locator('form')

  await form.getByLabel('Họ và tên').fill(
    'Nguyễn Văn A',
  )

  await form.getByLabel('Số điện thoại').fill(
    '0900000000',
  )

  // Evidence 02: Add resident form.
  await capture(bql, 'HT305-02-add-resident')

  const created = await submit(bql, 'POST', 201)

  assert.equal(created.fullName, 'Nguyễn Văn A')
  assert.equal(created.status, 'ACTIVE')

  await residentRow(bql, 'Nguyễn Văn A').waitFor()

  // Edit resident name.
  await button(
    residentRow(bql, 'Nguyễn Văn A'),
    'Sửa',
  ).click()

  await card.locator('form')
    .getByLabel('Họ và tên')
    .fill('Nguyễn Văn An')

  await submit(bql, 'PATCH', 200)

  await residentRow(bql, 'Nguyễn Văn An').waitFor()

  // Reject a second active household head.
  await button(
    residentRow(bql, 'Nguyễn Văn An'),
    'Đặt chủ hộ',
  ).click()

  await card.getByLabel('Là chủ hộ').check()

  const conflict = await submit(bql, 'PATCH', 409)

  assert.equal(conflict.code, 'ACTIVE_HEAD_EXISTS')

  await card.getByRole('alert').waitFor()

  await button(card, 'Hủy').click()

  // Release the current household head.
  await button(card, 'Bỏ chủ hộ').click()

  await card.getByLabel('Là chủ hộ').uncheck()

  await submit(bql, 'PATCH', 200)

  await button(card, 'Bỏ chủ hộ').waitFor({
    state: 'hidden',
  })

  // Assign the new household head.
  await button(
    residentRow(bql, 'Nguyễn Văn An'),
    'Đặt chủ hộ',
  ).click()

  await card.getByLabel('Là chủ hộ').check()

  await submit(bql, 'PATCH', 200)

  await residentRow(bql, 'Nguyễn Văn An')
    .getByText('Chủ hộ', { exact: true })
    .waitFor()

  // Mark resident as moved out.
  await button(
    residentRow(bql, 'Nguyễn Văn An'),
    'Chuyển đi',
  ).click()

  // Ngày chuyển đến mặc định là hôm nay của máy chủ, nên chuyển đi cùng ngày
  // đó; một ngày cố định sẽ bị từ chối khi đã qua ngày ấy.
  const movedOutOn = created.movedInOn
  assert.match(movedOutOn, /^\d{4}-\d{2}-\d{2}$/)

  await card.getByLabel('Ngày chuyển đi')
    .fill(movedOutOn)

  const moved = await submit(bql, 'POST', 200)

  assert.equal(moved.status, 'MOVED_OUT')
  assert.equal(moved.movedOutOn, movedOutOn)

  const history = residentRow(bql, 'Nguyễn Văn An')

  await history.getByText('Chuyển đi: ' + movedOutOn.split('-').reverse().join('/')).waitFor()

  assert.equal(
    await button(history, 'Sửa').count(),
    0,
  )

  // Evidence 03: Resident history after move-out.
  await capture(bql, 'HT305-03-moved-out')

  const accountant = await signIn(
    'demo_ketoan',
    process.env.AN_CU_ACCOUNTANT_PASSWORD,
  )

  const readOnly = await openA101(accountant)

  await residentRow(
    accountant,
    'Nguyễn Văn An',
  ).waitFor()

  for (const label of [
    '+ Thêm cư dân',
    'Sửa',
    'Đặt chủ hộ',
    'Bỏ chủ hộ',
    'Chuyển đi',
  ]) {
    assert.equal(
      await button(readOnly, label).count(),
      0,
    )
  }

  // Evidence 04: Accountant read-only screen.
  await capture(
    accountant,
    'HT305-04-accountant-read-only',
  )

  console.log('PASS AC-S3-09.1: create, edit, head assignment, 409')
  console.log('PASS AC-S3-09.2: move-out and preserved history')
  console.log('PASS AC-S3-09.3: accountant read-only UI')
  console.log('PASS HT3.05: four evidence screenshots')

} finally {
  await browser.close()
}