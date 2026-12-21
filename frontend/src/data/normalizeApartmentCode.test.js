import assert from 'node:assert/strict'
import test from 'node:test'
import { apartmentCodeValidationMessage, normalizeApartmentCode } from './normalizeApartmentCode.js'

test('chuẩn hóa khoảng trắng Unicode ở hai đầu mã căn hộ', () => {
  assert.equal(normalizeApartmentCode('\u00a0a101\u202f'), 'A101')
  assert.equal(normalizeApartmentCode('\u00a0\u202f'), '')
  assert.equal(normalizeApartmentCode('\u001ca101\u001f'), 'A101')
})

test('giữ chữ số mũ và dùng cùng quy tắc uppercase Unicode', () => {
  assert.equal(normalizeApartmentCode('QT-ß5'), 'QT-SS5')
  assert.equal(normalizeApartmentCode('A10¹'), 'A10¹')
})

test('kiểm tra giới hạn sau khi chuẩn hóa khoảng trắng và uppercase', () => {
  assert.equal(apartmentCodeValidationMessage(' ' + 'A'.repeat(32)), '')
  assert.match(apartmentCodeValidationMessage(' ' + 'A'.repeat(33)), /32 ký tự/)
  assert.match(apartmentCodeValidationMessage('ß'.repeat(17)), /32 ký tự/)
})
