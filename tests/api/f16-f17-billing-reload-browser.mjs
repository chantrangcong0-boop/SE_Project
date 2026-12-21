import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { join } from 'node:path'

// Run from the repo root after an API-mode build. All requests stay in the browser fixture.
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const dist = process.argv[2] || 'frontend/dist'
const origin = 'https://billing.invalid'
const billing = '/api/v1/billing/'
const failures = []
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE })
const target = (id) => ({ id, code: 'A' + id })

// Each case starts from a fresh page. `state` is what the server keeps, so a case can change it as another user would.
async function scenario(name, view, run) {
  const page = await browser.newPage({ serviceWorkers: 'block' })
  page.setDefaultTimeout(4000)
  const fee = { id: 1, code: 'PHI', name: 'Phí mẫu', calculationMethod: 'fixed', active: true, version: 0 }
  const state = {
    fees: [fee],
    apartments: [101, 102, 103].map((id) => ({ ...target(id), areaM2: 50, version: 0 })),
    period: { id: 5, periodCode: '2026-10', startsOn: '2026-10-01', endsBefore: '2026-11-01', status: 'OPEN',
      version: 0, scopeVersion: '1', fees: [{ ...fee, issued: false, targets: [target(101)] }] },
  }
  const sent = []
  const stale = { status: 409,
    json: { code: 'STALE_DATA', field: 'version', message: 'Dữ liệu đã được người khác thay đổi.' } }
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname
    if (url.origin !== origin) return route.abort()
    if (path === '/') return route.fulfill({ path: join(dist, 'index.html') })
    if (/^\/assets\/[\w.-]+$/.test(path)) return route.fulfill({ path: join(dist, path) })
    if (path === '/api/v1/auth/login') return route.fulfill({ json: {
      accessToken: randomBytes(32).toString('base64url'), tokenType: 'Bearer', expiresIn: 1800,
      user: { id: 1, username: 'demo', role: 'BQL' },
    } })
    if (path === '/api/v1/apartments') return route.fulfill({ json: state.apartments })
    if (request.method() === 'PATCH') {
      const body = request.postDataJSON()
      sent.push(body)
      if (path === billing + 'fees/1') {
        if (body.version !== state.fees[0].version) return route.fulfill(stale)
        Object.assign(state.fees[0], body, { version: body.version + 1 })
        return route.fulfill({ json: state.fees[0] })
      }
      if (path === billing + 'periods/5/scope') {
        if (body.version !== state.period.version) return route.fulfill(stale)
        setScope(state, Object.fromEntries(body.fees.map((row) => [row.feeTypeId, row.apartmentIds])))
        return route.fulfill({ json: state.period })
      }
      return route.abort()
    }
    if (path === billing + 'fees') return route.fulfill({ json: state.fees })
    if (path === billing + 'fees/1/rates') return route.fulfill({ json: [] })
    if (path === billing + 'periods') return route.fulfill({ json: [state.period] })
    if (path === billing + 'periods/5') return route.fulfill({ json: state.period })
    return route.abort()
  })
  const button = (label) => page.getByRole('button', { name: label, exact: true })
  try {
    await page.goto(origin + '/?view=' + view)
    await page.getByLabel('Tài khoản', { exact: true }).fill('demo')
    await page.getByLabel('Mật khẩu', { exact: true }).fill(randomBytes(16).toString('hex'))
    await button('Đăng nhập').click()
    await run({ page, button, state, sent, form: page.locator('form.billing-form') })
    console.log('PASS ' + name)
  } catch (error) {
    failures.push(name)
    console.log('FAIL ' + name + ': ' + error.message.split('\n').slice(0, 12).join(' '))
  } finally {
    await page.close()
  }
}

function setScope(state, targets) {
  state.period.fees = Object.entries(targets).map(([id, ids]) =>
    ({ ...state.fees.find((fee) => fee.id === Number(id)), issued: false, targets: ids.map(target) }))
  state.period.version += 1
  state.period.scopeVersion = String(Number(state.period.scopeVersion) + 1)
}

async function reload(button, form, save) {
  await button(save).click()
  await button('Tải lại dữ liệu mới').click()
  const note = form.getByText(/^Đã tải dữ liệu mới/)
  await note.waitFor()
  return note.innerText()
}

const scopeSent = (body) => Object.fromEntries(body.fees.map((row) => [row.feeTypeId, row.apartmentIds.toSorted()]))

await scenario('F-16 | Đổi tên không bật lại phí người khác vừa ngừng', 'fees', async ({ button, form, state, sent }) => {
  await button('Sửa loại phí').click()
  await form.getByLabel('Tên loại phí').fill('Phí đổi tên')
  Object.assign(state.fees[0], { calculationMethod: 'per_m2', active: false, version: 1 })
  await reload(button, form, 'Lưu loại phí')
  assert.equal(await form.getByLabel('Tên loại phí').inputValue(), 'Phí đổi tên')
  assert.equal(await form.getByLabel('Cách tính').inputValue(), 'per_m2')
  assert.equal(await form.getByLabel('Trạng thái loại phí').inputValue(), 'false')
  await button('Lưu loại phí').click()
  await form.waitFor({ state: 'detached' })
  assert.deepEqual(sent.at(-1),
    { code: 'PHI', name: 'Phí đổi tên', calculationMethod: 'per_m2', active: false, version: 1 })
})

await scenario('F-16 | Ô người dùng đã sửa được giữ qua hai lần tải lại', 'fees', async ({ button, form, state, sent }) => {
  await button('Sửa loại phí').click()
  await form.getByLabel('Trạng thái loại phí').selectOption('false')
  for (const name of ['Tên lần 1', 'Tên lần 2']) {
    Object.assign(state.fees[0], { name, version: state.fees[0].version + 1 })
    await reload(button, form, 'Lưu loại phí')
  }
  await button('Lưu loại phí').click()
  await form.waitFor({ state: 'detached' })
  assert.deepEqual(sent.at(-1), { code: 'PHI', name: 'Tên lần 2', calculationMethod: 'fixed', active: false, version: 2 })
})

await scenario('F-17 | Hai người cùng thêm căn thì giữ cả hai', 'periods', async ({ button, form, state, sent }) => {
  await button('Sửa phạm vi').click()
  await form.getByLabel('A102', { exact: true }).check()
  setScope(state, { 1: [101, 103] })
  assert.match(await reload(button, form, 'Lưu phạm vi'), /PHI thêm A103/)
  await form.getByText('Đã chọn 3 căn · 3 kết quả').waitFor()
  await button('Lưu phạm vi').click()
  await form.waitFor({ state: 'detached' })
  assert.deepEqual(scopeSent(sent.at(-1)), { 1: [101, 102, 103] })
})

await scenario('F-17 | Căn người dùng bỏ vẫn bỏ, căn người khác thêm vẫn còn qua hai lần tải lại', 'periods',
  async ({ button, form, state, sent }) => {
    await button('Sửa phạm vi').click()
    await form.getByLabel('A101', { exact: true }).uncheck()
    await form.getByLabel('A102', { exact: true }).check()
    for (const targets of [[101, 103], [103]]) {
      setScope(state, { 1: targets })
      await reload(button, form, 'Lưu phạm vi')
    }
    await button('Lưu phạm vi').click()
    await form.waitFor({ state: 'detached' })
    assert.deepEqual(scopeSent(sent.at(-1)), { 1: [102, 103] })
  })

await scenario('F-17 | Phí và căn vừa được tạo hiện trong form và lưu được', 'periods',
  async ({ button, form, state, sent }) => {
    await button('Sửa phạm vi').click()
    await form.getByLabel('A102', { exact: true }).check()
    state.fees.push({ id: 2, code: 'MOI', name: 'Phí mới', calculationMethod: 'fixed', active: true, version: 0 })
    state.apartments.push({ ...target(104), areaM2: 50, version: 0 })
    setScope(state, { 1: [101], 2: [104] })
    assert.match(await reload(button, form, 'Lưu phạm vi'), /MOI thêm A104/)
    const added = form.getByRole('group', { name: 'Căn hộ áp dụng · MOI' })
    assert.equal(await added.getByLabel('A104', { exact: true }).isChecked(), true)
    await button('Lưu phạm vi').click()
    await form.waitFor({ state: 'detached' })
    assert.deepEqual(scopeSent(sent.at(-1)), { 1: [101, 102], 2: [104] })
  })

await browser.close()
assert.deepEqual(failures, [])
console.log('PASS F-16 F-17')
