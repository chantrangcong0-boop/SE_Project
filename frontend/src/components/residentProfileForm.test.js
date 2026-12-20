import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MIN_DATE_OF_BIRTH,
  editIdNumberHint,
  maskedIdNumber,
  residentEditPatch,
  residentProfilePayload,
  validateResidentDates,
} from './residentProfileForm.js'

const baseForm = {
  fullName: 'Nguyễn Văn A',
  phone: '0900000001',
  isHead: false,
  gender: 'FEMALE',
  dateOfBirth: '1990-05-20',
  idNumber: '',
  relationship: ' Con ',
  movedInOn: '',
  movedOutOn: '',
}

const baseResident = {
  id: 1001,
  fullName: 'Nguyễn Văn A',
  phone: '0900000001',
  isHead: false,
  gender: 'FEMALE',
  dateOfBirth: '1990-05-20',
  idNumber: '0001',
  relationship: 'Con',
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

test('B-05: chặn ngày sinh ngoài [1900-01-01, hôm nay] và ngày chuyển đến/chuyển đi sau hôm nay', () => {
  const today = '2026-12-19'
  assert.equal(MIN_DATE_OF_BIRTH, '1900-01-01')

  assert.equal(validateResidentDates({ ...baseForm, dateOfBirth: '1899-12-31' }, 'create', null, today),
    'Ngày sinh phải từ năm 1900 đến hôm nay.')
  assert.equal(validateResidentDates({ ...baseForm, dateOfBirth: '2026-12-20' }, 'edit', null, today),
    'Ngày sinh phải từ năm 1900 đến hôm nay.')
  assert.equal(validateResidentDates({ ...baseForm, dateOfBirth: '1900-01-01' }, 'create', null, today), '')
  assert.equal(validateResidentDates({ ...baseForm, dateOfBirth: today }, 'create', null, today), '')

  assert.equal(validateResidentDates({ ...baseForm, movedInOn: '2026-12-20' }, 'create', null, today),
    'Ngày chuyển đến không được sau hôm nay.')
  assert.equal(validateResidentDates({ ...baseForm, movedInOn: today }, 'create', null, today), '')

  const active = { movedInOn: '2026-12-01' }
  assert.equal(validateResidentDates({ ...baseForm, movedOutOn: '' }, 'move-out', active, today),
    'Vui lòng chọn ngày chuyển đi.')
  assert.equal(validateResidentDates({ ...baseForm, movedOutOn: '2026-11-30' }, 'move-out', active, today),
    'Ngày chuyển đi không được trước ngày chuyển đến.')
  assert.equal(validateResidentDates({ ...baseForm, movedOutOn: '2026-12-20' }, 'move-out', active, today),
    'Ngày chuyển đi không được sau hôm nay.')
  assert.equal(validateResidentDates({ ...baseForm, movedOutOn: today }, 'move-out', active, today), '')
})

test('B-09: chỉ đổi họ tên thì PATCH chỉ gửi fullName, không gửi lại phone hay trường khác', () => {
  const patch = residentEditPatch({ ...baseForm, fullName: ' Nguyễn Văn An ' }, baseResident)
  assert.deepEqual(patch, { fullName: 'Nguyễn Văn An' })
  assert.equal(Object.hasOwn(patch, 'phone'), false)
  assert.equal(Object.hasOwn(patch, 'isHead'), false)
  assert.equal(Object.hasOwn(patch, 'idNumber'), false)
})

test('B-09: xóa trường tùy chọn gửi null; không sửa gì trả object rỗng; nhập CCCD mới gửi idNumber', () => {
  assert.deepEqual(residentEditPatch(baseForm, baseResident), {})

  assert.deepEqual(
    residentEditPatch({ ...baseForm, phone: '   ', gender: '', dateOfBirth: '', relationship: '' }, baseResident),
    { phone: null, gender: null, dateOfBirth: null, relationship: null },
  )

  assert.deepEqual(
    residentEditPatch({ ...baseForm, idNumber: ' 001090000099 ', isHead: true }, baseResident),
    { isHead: true, idNumber: '001090000099' },
  )
})
