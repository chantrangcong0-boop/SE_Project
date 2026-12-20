import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeApartmentCode } from './normalizeApartmentCode.js'

test('chuẩn hóa khoảng trắng Unicode ở hai đầu mã căn hộ', () => {
  assert.equal(normalizeApartmentCode('\u00a0a101\u202f'), 'A101')
  assert.equal(normalizeApartmentCode('\u00a0\u202f'), '')
  assert.equal(normalizeApartmentCode('\u001ca101\u001f'), 'A101')
})
