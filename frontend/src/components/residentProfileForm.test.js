import assert from 'node:assert/strict'
import test from 'node:test'
import { editIdNumberHint, maskedIdNumber, residentProfilePayload } from './residentProfileForm.js'

const baseForm = {
  gender: 'FEMALE',
  dateOfBirth: '1990-05-20',
  idNumber: '',
  relationship: ' Con ',
}

test('B-04: form sửa bỏ qua idNumber khi để trống để giữ nguyên CCCD đã lưu', () => {
  const payload = residentProfilePayload(baseForm, 'edit')
  assert.deepEqual(payload, {
    gender: 'FEMALE',
    dateOfBirth: '1990-05-20',
    relationship: 'Con',
  })
  assert.equal(Object.hasOwn(payload, 'idNumber'), false)
})

test('B-04: form sửa chỉ gửi idNumber khi BQL nhập số mới, form tạo vẫn gửi null khi trống', () => {
  assert.deepEqual(residentProfilePayload({ ...baseForm, idNumber: ' 001090000002 ' }, 'edit'), {
    gender: 'FEMALE',
    dateOfBirth: '1990-05-20',
    relationship: 'Con',
    idNumber: '001090000002',
  })
  assert.deepEqual(residentProfilePayload(baseForm, 'create'), {
    gender: 'FEMALE',
    dateOfBirth: '1990-05-20',
    relationship: 'Con',
    idNumber: null,
  })
})

test('B-04: hiển thị 4 số cuối CCCD và gợi ý giữ nguyên theo QĐ-V2-03', () => {
  assert.equal(maskedIdNumber('1234'), '••••••••1234')
  assert.equal(maskedIdNumber(null), '')
  assert.equal(editIdNumberHint('1234'), 'Hiện tại: ••••1234, để trống nếu giữ nguyên')
  assert.equal(editIdNumberHint(null), '')
})
