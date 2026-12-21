import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { freshVehicleDate, vehicleHeading } from './vehicleListLogic.js'

test('CX-16-01: ngày mặc định cũ được thay bằng ngày mới nhưng ngày người dùng nhập được giữ', () => {
  assert.equal(freshVehicleDate('2026-12-20', '2026-12-20', '2026-12-21'), '2026-12-21')
  assert.equal(freshVehicleDate('2026-12-19', '2026-12-20', '2026-12-21'), '2026-12-19')
})

test('CX-7-05: chỉ hiện số xe sau khi tải thành công', () => {
  const rows = [{ status: 'ACTIVE' }, { status: 'REMOVED' }]
  assert.equal(vehicleHeading({ loading: true, rows: [], error: null }), 'Phương tiện')
  assert.equal(vehicleHeading({ loading: false, rows: [], error: new Error('failed') }), 'Phương tiện')
  assert.equal(vehicleHeading({ loading: false, rows, error: null }), 'Phương tiện (1 đang gửi)')
})

test('CX-16-02 và CX-4-02: hai form tách lỗi và ô biển số không cắt chuỗi dán', async () => {
  const source = await readFile(new URL('VehicleList.jsx', import.meta.url), 'utf8')
  assert.match(source, /registerError/)
  assert.match(source, /removeError/)
  assert.match(source, /visibilitychange/)
  assert.match(source, /setEditing\(false\)[\s\S]*registerButton\.current\?\.focus\(\)/)
  assert.match(source, /setRemovingId\(null\)/)
  assert.doesNotMatch(source, /maxLength=\{16\}/)
})
