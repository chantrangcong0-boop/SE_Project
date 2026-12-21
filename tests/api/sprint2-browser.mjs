import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const url = new URL(process.env.ANCU_SPRINT2_UI || 'http://127.0.0.1:5173')
assert.equal(process.env.ANCU_DISPOSABLE_DEMO, '1', 'Use the disposable smoke-image runner')
assert.ok(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname), 'Run only against a fresh local demo database')
const bqlPassword = process.env.AN_CU_BQL_PASSWORD
const accountantPassword = process.env.AN_CU_ACCOUNTANT_PASSWORD
assert.ok(bqlPassword && accountantPassword, 'Set the two Sprint 2 demo password variables')
const evidence = process.env.ANCU_SPRINT2_EVIDENCE
if (evidence) await mkdir(evidence, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })

const button = (page, name) => page.getByRole('button', { name, exact: true })
const text = (page, value) => page.getByText(value, { exact: true }).first().waitFor()
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).waitFor()
const row = (page, value) => page.getByRole('row').filter({ hasText: value })
const feeMenu = 'Danh mục phí'
const periodMenu = 'Kỳ thu'
const receivableMenu = 'Khoản phải thu'
const selectedFee = 'DEMO-AREA'
const amount = '490.000 đ'
const api = '/api/v1'

async function capture(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, name), animations: 'disabled', fullPage: true })
}

async function signIn(username, password) {
  const page = await browser.newPage({ baseURL: url.origin, viewport: { width: 1340, height: 900 } })
  page.setDefaultTimeout(7000)
  await page.goto(url.href)
  await page.getByLabel('Tài khoản').fill(username)
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password)
  await button(page, 'Đăng nhập').click()
  await button(page, feeMenu).waitFor()
  return page
}

async function selectDemo(page, value) {
  await button(page, receivableMenu).click()
  await page.getByLabel('Kỳ thu', { exact: true }).selectOption(value)
  await page.getByLabel('Loại phí áp dụng').selectOption('1')
}

async function preview(page) {
  await button(page, 'Xem trước').click()
  await heading(page, 'Bản tính trước')
  const previewHeading = page.getByRole('heading', { name: 'Bản tính trước', exact: true })
  await previewHeading.and(page.locator(':focus')).waitFor()
  await page.getByText(/^Ngày áp giá .*Theo ngày thực hiện, giờ Việt Nam$/).waitFor()
  const table = page.getByRole('region', { name: 'Bảng tính trước' })
  await row(table, 'A101').getByText(amount, { exact: true }).waitFor()
}

async function expectIssued(page) {
  await heading(page, 'Khoản phải thu đã phát hành')
  await text(page, amount)
  await text(page, '927.500 đ')
  const detail = page.locator('summary').filter({ hasText: `Chi tiết A101 · ${selectedFee}` })
  await detail.click()
  await text(page, '7.000 đ/m²')
  await text(page, '70 m²')
}

try {
  const bql = await signIn('demo_bql', bqlPassword)
  const accountant = await signIn('demo_ketoan', accountantPassword)
  await button(bql, 'Căn hộ').click()
  await bql.getByRole('row').filter({ hasText: 'A101' }).waitFor()
  await button(bql, 'Xem chi tiết căn hộ A101').click()
  await button(bql, 'Sửa diện tích').press('Enter')
  await bql.getByLabel('Diện tích (m²)').and(bql.locator(':focus')).waitFor()
  await button(bql, 'Hủy').press('Enter')
  await button(bql, 'Sửa diện tích').and(bql.locator(':focus')).waitFor()
  await button(bql, 'Quay lại danh sách').click()
  await button(bql, 'Thêm căn hộ').click()
  await bql.locator('input[name="code"]:focus').waitFor()
  await button(bql, 'Hủy').click()
  await button(bql, 'Thêm căn hộ').and(bql.locator(':focus')).waitFor()
  await bql.getByPlaceholder('Nhập mã căn hộ').fill('a10')
  await button(bql, 'Tìm kiếm').click()
  await text(bql, '2 kết quả cho “A10”')
  await bql.getByLabel('Sắp xếp căn hộ').selectOption('area-asc')
  assert.deepEqual(await bql.locator('tbody tr').allTextContents().then((rows) => rows.map((item) => item.match(/A10[12]/)?.[0])), ['A102', 'A101'])

  await bql.keyboard.press('Control+k')
  const quickSearch = bql.getByRole('combobox', { name: 'Tên trang hoặc mã căn hộ' })
  await quickSearch.fill('kỳ')
  await quickSearch.press('Escape')
  await bql.getByRole('button', { name: /^Tìm trang hoặc mã căn hộ/ }).and(bql.locator(':focus')).waitFor()
  await bql.keyboard.press('Control+k')
  await quickSearch.fill('kỳ')
  await quickSearch.press('ArrowDown')
  assert.equal(await bql.getByRole('option', { name: 'Kỳ thu', exact: true }).getAttribute('aria-selected'), 'true')
  await quickSearch.press('Enter')
  await heading(bql, periodMenu)
  await button(bql, feeMenu).click()
  await button(bql, 'Thêm loại phí').press('Enter')
  await bql.getByLabel('Mã phí').and(bql.locator(':focus')).waitFor()
  await button(bql, 'Hủy').press('Enter')
  await button(bql, 'Thêm loại phí').and(bql.locator(':focus')).waitFor()
  await button(bql, 'Thêm loại phí').press('Enter')
  await bql.getByLabel('Mã phí').fill('S2-UI')
  await bql.getByLabel('Tên loại phí').fill('Phí kiểm thử tích hợp')
  await button(bql, 'Lưu loại phí').click()
  await text(bql, 'Đã lưu loại phí.')
  const editFee = row(bql, 'S2-UI').getByRole('button', { name: 'Sửa loại phí' })
  await editFee.press('Enter')
  await bql.getByLabel('Tên loại phí').and(bql.locator(':focus')).waitFor()
  await button(bql, 'Hủy').press('Enter')
  await editFee.and(bql.locator(':focus')).waitFor()
  await editFee.press('Enter')
  await bql.getByLabel('Tên loại phí').fill('Phí cố định kiểm thử')
  await button(bql, 'Lưu loại phí').click()
  await row(bql, 'S2-UI').getByText('Phí cố định kiểm thử').waitFor()

  await button(bql, 'Thêm đơn giá').press('Enter')
  await bql.getByLabel('Đơn giá (đ/căn)', { exact: true }).and(bql.locator(':focus')).waitFor()
  await button(bql, 'Hủy').press('Enter')
  await button(bql, 'Thêm đơn giá').and(bql.locator(':focus')).waitFor()
  await button(bql, 'Thêm đơn giá').press('Enter')
  await bql.getByLabel('Đơn giá (đ/căn)', { exact: true }).fill('125000')
  await bql.getByLabel('Ngày bắt đầu hiệu lực').fill('2026-10-01')
  await button(bql, 'Lưu đơn giá').click()
  await text(bql, '125.000 đ/căn')
  await button(bql, 'Sửa đơn giá').press('Enter')
  await bql.getByLabel('Đơn giá (đ/căn)', { exact: true }).and(bql.locator(':focus')).waitFor()
  await button(bql, 'Hủy').press('Enter')
  await button(bql, 'Sửa đơn giá').and(bql.locator(':focus')).waitFor()
  await button(bql, 'Sửa đơn giá').press('Enter')
  await bql.getByLabel('Đơn giá (đ/căn)', { exact: true }).fill('126000')
  await button(bql, 'Lưu đơn giá').click()
  await text(bql, '126.000 đ/căn')
  await button(bql, 'Thêm đơn giá').click()
  await bql.getByLabel('Đơn giá (đ/căn)', { exact: true }).fill('130000')
  await bql.getByLabel('Ngày bắt đầu hiệu lực').fill('2026-11-01')
  await button(bql, 'Lưu đơn giá').click()
  await text(bql, 'Khoảng hiệu lực trùng với một đơn giá đã có.')
  assert.equal(await bql.getByLabel('Ngày bắt đầu hiệu lực').getAttribute('aria-invalid'), 'true')
  await button(bql, 'Hủy').click()
  await capture(bql, 'sprint2-config.png')
  console.log('TC-S2-11/12: created and edited fee/rate, read back, overlap error bound to field')

  await button(bql, periodMenu).click()
  await button(bql, 'Tạo kỳ thu').click()
  await bql.getByLabel('Tháng thu').fill('2027-01')
  await bql.getByRole('checkbox', { name: /S2-UI/ }).check()
  const picker = bql.getByRole('group', { name: 'Căn hộ áp dụng · S2-UI' })
  await picker.getByLabel('Tìm theo mã căn hộ').fill('a10')
  await picker.getByRole('button', { name: 'Chọn tất cả kết quả' }).click()
  await picker.getByText('Đã chọn 2 căn · 2 kết quả').waitFor()
  await button(bql, 'Lưu kỳ thu').click()
  await text(bql, 'Đã tạo kỳ thu 2027-01.')
  await row(bql, '2027-01').getByText('S2-UI · A101, A102', { exact: true }).waitFor()
  const staleBql = await signIn('demo_bql', bqlPassword)
  await button(staleBql, periodMenu).click()
  const stalePeriod = row(staleBql, '2027-01')
  await stalePeriod.getByText('S2-UI · A101, A102', { exact: true }).waitFor()
  await stalePeriod.getByRole('button', { name: 'Sửa phạm vi' }).click()
  const stalePicker = staleBql.getByRole('group', { name: 'Căn hộ áp dụng · S2-UI' })
  await row(bql, '2027-01').getByRole('button', { name: 'Sửa phạm vi' }).click()
  const targetSearch = picker.getByLabel('Tìm theo mã căn hộ')
  await targetSearch.fill('a102')
  await picker.getByRole('button', { name: 'Bỏ chọn kết quả' }).click()
  await picker.getByText('Đã chọn 1 căn · 1 kết quả').waitFor()
  await targetSearch.evaluate((input) => {
    input.form.addEventListener('submit', () => { input.dataset.submitted = 'yes' }, { once: true })
  })
  await targetSearch.press('Enter')
  assert.equal(await targetSearch.getAttribute('data-submitted'), null, 'Enter in target search must not submit the scope')
  await button(bql, 'Lưu phạm vi').click()
  await text(bql, 'Đã cập nhật phạm vi kỳ 2027-01.')
  await row(bql, '2027-01').getByText('S2-UI · A101', { exact: true }).waitFor()
  console.log('TC-S2-13: bulk creation, filtered scope edit and persisted targets')

  await stalePicker.getByLabel('Tìm theo mã căn hộ').fill('a101')
  await stalePicker.getByRole('button', { name: 'Bỏ chọn kết quả' }).click()
  await stalePicker.getByText('Đã chọn 1 căn · 1 kết quả').waitFor()
  const [staleResponse] = await Promise.all([
    staleBql.waitForResponse((response) => response.request().method() === 'PATCH'
      && /\/api\/v1\/billing\/periods\/\d+\/scope$/.test(new URL(response.url()).pathname)),
    button(staleBql, 'Lưu phạm vi').click(),
  ])
  // E-05 · QĐ-V2-07: the stale tab is refused with STALE_DATA and keeps what the user picked.
  assert.equal(staleResponse.status(), 409)
  assert.equal((await staleResponse.json()).code, 'STALE_DATA')
  await text(staleBql, 'Dữ liệu đã được người khác thay đổi. Vui lòng tải lại trước khi lưu.')
  const reloadScope = button(staleBql, 'Tải lại dữ liệu mới')
  await reloadScope.waitFor()
  assert.equal(await button(staleBql, 'Lưu phạm vi').isDisabled(), true)
  await capture(staleBql, 'ht-03-scope-conflict.png')
  await reloadScope.click()
  await staleBql.getByText(/Đã tải dữ liệu mới: phạm vi trên máy chủ gồm S2-UI \(1 căn\)/).waitFor()
  await staleBql.getByText(/Người khác vừa đổi: S2-UI bỏ A102\./).waitFor()
  // F-17: the other user removed A102 and this user unticked A101, so nothing is left to save.
  assert.equal(await stalePicker.getByRole('checkbox', { name: /A101/ }).isChecked(), false)
  await stalePicker.getByText('Đã chọn 0 căn · 1 kết quả').waitFor()
  assert.equal(await button(staleBql, 'Lưu phạm vi').isDisabled(), true)
  await stalePicker.getByRole('checkbox', { name: /A101/ }).check()
  assert.equal(await button(staleBql, 'Lưu phạm vi').isDisabled(), false)
  await stalePeriod.getByText('S2-UI · A101', { exact: true }).waitFor()
  await button(staleBql, 'Hủy').click()
  const reopenScope = stalePeriod.getByRole('button', { name: 'Sửa phạm vi' })
  await reopenScope.and(staleBql.locator(':focus')).waitFor()
  await reopenScope.click()
  assert.equal(await stalePicker.getByRole('checkbox', { name: /A101/ }).isChecked(), true)
  assert.equal(await stalePicker.getByRole('checkbox', { name: /A102/ }).isChecked(), false)
  await capture(staleBql, 'ht-03-scope-reloaded.png')
  await staleBql.close()
  console.log('HT.03.2 · E-05: stale scope returned 409 STALE_DATA, reload merged both changes, cancel kept A101')

  await button(accountant, feeMenu).click()
  const demoFee = row(accountant, selectedFee)
  await demoFee.getByRole('button', { name: 'Xem đơn giá' }).click()
  await text(accountant, '7.000 đ/m²')
  for (const label of ['Thêm loại phí', 'Sửa loại phí', 'Thêm đơn giá', 'Sửa đơn giá']) {
    assert.equal(await button(accountant, label).count(), 0)
  }
  await button(accountant, periodMenu).click()
  await row(accountant, '2027-01').getByText('S2-UI · A101').waitFor()
  assert.equal(await button(accountant, 'Tạo kỳ thu').count(), 0)
  assert.equal(await button(accountant, 'Sửa phạm vi').count(), 0)

  const login = await accountant.request.post(api + '/auth/login', {
    data: { username: 'demo_ketoan', password: accountantPassword },
  })
  assert.equal(login.status(), 200)
  const headers = { Authorization: 'Bearer ' + (await login.json()).accessToken }
  const config = api + '/billing'
  const reads = [config + '/fees', config + '/fees/1/rates', config + '/periods']
  async function snapshot() {
    return Promise.all(reads.map(async (path) => {
      const response = await accountant.request.get(path, { headers })
      assert.equal(response.status(), 200)
      return response.json()
    }))
  }
  const before = await snapshot()
  for (const [method, path] of [
    ['POST', '/fees'], ['PATCH', '/fees/1'], ['POST', '/fees/1/rates'],
    ['PATCH', '/fees/1/rates/1'], ['POST', '/periods'], ['PATCH', '/periods/1/scope'],
  ]) {
    const response = await accountant.request.fetch(config + path, { method, headers, data: {} })
    assert.equal(response.status(), 403, method + ' ' + path)
  }
  assert.deepEqual(await snapshot(), before)
  console.log('TC-S2-14: accountant viewed real data and could not write UI/API; persisted config unchanged')

  await selectDemo(bql, '1')
  await selectDemo(accountant, '1')
  await button(accountant, feeMenu).click()
  await accountant.goBack()
  await heading(accountant, receivableMenu)
  await accountant.getByLabel('Loại phí áp dụng').locator('option[value="1"]').waitFor({ state: 'attached' })
  assert.equal(await accountant.getByLabel('Kỳ thu', { exact: true }).inputValue(), '1')
  assert.equal(await accountant.getByLabel('Loại phí áp dụng').inputValue(), '1')
  await text(accountant, 'Kỳ này chưa có khoản phải thu.')
  await preview(bql)
  await preview(accountant)
  await capture(accountant, 'sprint2-preview.png')
  await button(accountant, 'Phát hành khoản phải thu').click()
  const confirmation = accountant.getByRole('dialog', { name: 'Xác nhận phát hành' })
  await confirmation.getByText(/Ngày áp giá/).waitFor()
  await confirmation.getByRole('button', { name: 'Xác nhận phát hành', exact: true }).click()
  await text(accountant, 'Đã phát hành 2 khoản cho kỳ 2026-10.')
  await expectIssued(accountant)
  await accountant.getByLabel('Tìm căn hộ trong danh sách').fill('a101')
  await accountant.getByLabel('Lọc loại phí trong danh sách').selectOption(selectedFee)
  await text(accountant, 'Hiển thị 1/2 khoản của kỳ.')
  await text(accountant, '927.500 đ')
  assert.equal(await row(accountant, 'A102').count(), 0)
  await accountant.getByLabel('Tìm căn hộ trong danh sách').clear()
  await accountant.getByLabel('Lọc loại phí trong danh sách').selectOption('')
  await capture(accountant, 'sprint2-issued.png')
  await button(bql, 'Phát hành khoản phải thu').click()
  await bql.getByRole('dialog').getByRole('button', { name: 'Xác nhận phát hành', exact: true }).click()
  await text(bql, 'Khoản phải thu đã được phát hành. Hệ thống đang tải lại danh sách kỳ.')
  await expectIssued(bql)
  await capture(bql, 'sprint2-duplicate.png')

  const listUrl = api + '/receivables?periodId=1'
  const list = await accountant.request.get(listUrl, { headers })
  assert.equal(list.status(), 200)
  const persisted = await list.json()
  assert.deepEqual(persisted.map(({ apartmentCode, amountVndExact, status }) => [apartmentCode, amountVndExact, status]), [
    ['A101', '490000', 'UNPAID'], ['A102', '437500', 'UNPAID'],
  ])
  assert.ok(persisted.every(({ periodId, feeTypeId }) => periodId === 1 && feeTypeId === 1))
  await accountant.getByLabel('Kỳ thu', { exact: true }).selectOption('2')
  await text(accountant, 'Kỳ này chưa có khoản phải thu.')
  assert.equal(await accountant.getByText(amount, { exact: true }).count(), 0)
  const second = await accountant.request.get(api + '/receivables?periodId=2', { headers })
  assert.deepEqual(await second.json(), [])
  await accountant.getByLabel('Loại phí áp dụng').selectOption('1')
  await preview(accountant)
  await button(accountant, 'Phát hành khoản phải thu').click()
  await accountant.getByRole('dialog').getByRole('button', { name: 'Xác nhận phát hành', exact: true }).click()
  await text(accountant, 'Đã phát hành 1 khoản cho kỳ 2026-11.')
  const secondPeriodTable = accountant.getByRole('region', { name: 'Bảng khoản đã phát hành' })
  // Khoản chưa thu hiện số này ở cả "Số phải thu" lẫn "Còn nợ", nên lấy ô đầu tiên thay vì chế độ strict.
  await row(secondPeriodTable, 'A101').getByText(amount, { exact: true }).first().waitFor()
  assert.equal(await secondPeriodTable.locator('tbody').getByRole('row').count(), 1)
  const firstAfter = await accountant.request.get(listUrl, { headers })
  assert.deepEqual(await firstAfter.json(), persisted)
  console.log('TC-S2-03/05/16: browser preview, publish A101 490000, persisted snapshots, duplicate rejection and isolated second period')

  const configuredFee = before[0].find(({ code }) => code === 'S2-UI')
  const configuredPeriod = before[2].find(({ periodCode }) => periodCode === '2027-01')
  assert.ok(configuredFee && configuredPeriod)
  await bql.getByLabel('Kỳ thu', { exact: true }).selectOption(String(configuredPeriod.id))
  await bql.getByLabel('Loại phí áp dụng').selectOption(String(configuredFee.id))
  await button(bql, 'Xem trước').click()
  await text(bql, '126.000 đ')
  const bqlLogin = await bql.request.post(api + '/auth/login', { data: { username: 'demo_bql', password: bqlPassword } })
  assert.equal(bqlLogin.status(), 200)
  const bqlHeaders = { Authorization: 'Bearer ' + (await bqlLogin.json()).accessToken }
  const ratePath = `${config}/fees/${configuredFee.id}/rates`
  const rates = await bql.request.get(ratePath, { headers: bqlHeaders })
  assert.equal(rates.status(), 200)
  const [rate] = await rates.json()
  const fees = await bql.request.get(`${config}/fees`, { headers: bqlHeaders })
  const { version } = (await fees.json()).find(({ id }) => id === configuredFee.id)
  const edit = await bql.request.patch(`${ratePath}/${rate.id}`, {
    headers: bqlHeaders,
    data: { unitPriceVnd: 127000, effectiveFrom: rate.effectiveFrom, version },
  })
  assert.equal(edit.status(), 200)
  await button(bql, 'Phát hành khoản phải thu').click()
  await bql.getByRole('dialog').getByRole('button', { name: 'Xác nhận phát hành', exact: true }).click()
  await text(bql, 'Dữ liệu đã thay đổi. Hãy xem trước lại rồi xác nhận.')
  const newPeriodUrl = `${api}/receivables?periodId=${configuredPeriod.id}`
  const notYetIssued = await bql.request.get(newPeriodUrl, { headers: bqlHeaders })
  assert.deepEqual(await notYetIssued.json(), [])
  await button(bql, 'Xem trước').click()
  await text(bql, '127.000 đ')
  await button(bql, 'Phát hành khoản phải thu').click()
  await bql.getByRole('dialog').getByRole('button', { name: 'Xác nhận phát hành', exact: true }).click()
  await text(bql, 'Đã phát hành 1 khoản cho kỳ 2027-01.')
  const freshAmounts = await bql.request.get(newPeriodUrl, { headers: bqlHeaders })
  assert.deepEqual((await freshAmounts.json()).map(({ amountVndExact }) => amountVndExact), ['127000'])
  await button(bql, periodMenu).click()
  await row(bql, '2027-01').getByText('Đã khóa phạm vi').waitFor()
  console.log('TC-S2-15: BQL rejected outdated confirmation, recalculated after rate change and then published')

  const closeMonth = '2027-02'
  const apartmentId = configuredPeriod.fees[0].targets[0].id
  const created = await bql.request.post(config + '/periods', {
    headers: bqlHeaders,
    data: {
      periodCode: closeMonth, startsOn: '2027-02-01', endsBefore: '2027-03-01',
      fees: [1, configuredFee.id].map((feeTypeId) => ({ feeTypeId, apartmentIds: [apartmentId] })),
    },
  })
  assert.equal(created.status(), 201)
  const closePeriod = await created.json()
  const closePath = `${config}/periods/${closePeriod.id}`
  async function issueBeforeClose(feeTypeId) {
    const issued = await accountant.request.post(api + '/receivables/issue', {
      headers, data: { periodId: closePeriod.id, feeTypeId },
    })
    assert.equal(issued.status(), 201)
  }
  await button(bql, receivableMenu).click()
  await button(bql, periodMenu).click()
  await row(bql, closeMonth).waitFor()
  await issueBeforeClose(1)
  await button(bql, `Đóng kỳ ${closeMonth}`).click()
  const closeDialog = bql.getByRole('dialog')
  await text(closeDialog, 'Chưa phát hành: S2-UI. Đóng kỳ rồi sẽ không phát hành được nữa.')
  await issueBeforeClose(configuredFee.id)
  const confirmClose = button(closeDialog, 'Xác nhận đóng kỳ')
  await confirmClose.click()
  await closeDialog.getByRole('alert').filter({ hasText: 'Danh sách phí chưa phát hành đã thay đổi' }).waitFor()
  const stillOpen = await bql.request.get(closePath, { headers: bqlHeaders })
  assert.equal((await stillOpen.json()).status, 'OPEN')
  await text(closeDialog, 'Không còn loại phí đang áp dụng nào chưa phát hành.')
  await confirmClose.click()
  await text(bql, `Đã đóng kỳ ${closeMonth}.`)
  console.log('E-10: Chromium and MySQL verified the current warning and reconfirmation after issuance')

  await accountant.route('**/api/v1/receivables?periodId=1', (route) => route.abort(), { times: 1 })
  await accountant.getByLabel('Kỳ thu', { exact: true }).selectOption('1')
  await text(accountant, 'Không thể kết nối hoặc xử lý yêu cầu. Vui lòng thử lại.')
  await button(accountant, 'Thử lại').click()
  await text(accountant, amount)
  const reloadedPeriods = accountant.waitForResponse(response =>
    new URL(response.url()).pathname === config + '/periods' && response.request().method() === 'GET')
  const reloadedList = accountant.waitForResponse((response) =>
    response.url() === new URL(listUrl, url).href && response.request().method() === 'GET')
  await button(accountant, 'Tải lại').click()
  assert.equal((await reloadedPeriods).status(), 200)
  const reloaded = await reloadedList
  assert.equal(reloaded.status(), 200)
  assert.deepEqual(await reloaded.json(), persisted)
  await expectIssued(accountant)
  await capture(accountant, 'sprint2-period-reload.png')
  console.log('REG-S2-01: November shows one A101 row; October reload fetched and restored both original snapshots')
  await accountant.setViewportSize({ width: 390, height: 844 })
  assert.ok(await accountant.locator('body').evaluate((body) => body.scrollWidth <= window.innerWidth))
  await button(accountant, 'Căn hộ').click()
  await row(accountant, 'A101').waitFor()
  console.log('TC-S2-17: network failure/retry, mobile layout, Sprint 1 A101 list regression')

  await button(bql, 'Căn hộ').click()
  await row(bql, 'A102').getByRole('button').click()
  bql.once('dialog', (confirmation) => confirmation.accept())
  await button(bql, 'Xóa căn hộ').click()
  await text(bql, 'Không thể xóa căn hộ đang nằm trong phạm vi tính phí của một kỳ thu.')

  await accountant.route('**/api/v1/receivables?periodId=1',
    (route) => route.fulfill({ json: [{ amountVndExact: 'bad' }] }), { times: 1 })
  await button(accountant, receivableMenu).click()
  await accountant.getByLabel('Kỳ thu', { exact: true }).selectOption('1')
  await text(accountant, 'Máy chủ trả dữ liệu không hợp lệ. Vui lòng tải lại hoặc liên hệ hỗ trợ.')
  await button(accountant, 'Thử lại').click()
  await text(accountant, amount)

  const revoked = accountant.waitForRequest((request) => request.url().endsWith('/api/v1/auth/logout'))
  await accountant.locator('.workspace-account summary').click()
  await button(accountant, 'Đăng xuất').click()
  const logoutRequest = await revoked
  assert.equal((await logoutRequest.response()).status(), 204)
  const replay = await accountant.request.get(api + '/apartments', {
    headers: { Authorization: await logoutRequest.headerValue('authorization') },
  })
  assert.equal(replay.status(), 401)
  await accountant.getByLabel('Tài khoản', { exact: true }).and(accountant.locator(':focus')).waitFor()
  console.log('Hardening: billing delete explanation, malformed DTO recovery and server-side logout')
} finally {
  await browser.close()
}
