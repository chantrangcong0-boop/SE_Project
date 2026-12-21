import assert from 'node:assert/strict'
import test from 'node:test'
import {
  MIN_DATE_OF_BIRTH,
  editIdNumberHint,
  maskedIdNumber,
  residentEditPatch,
  residentFormAfterReload,
  residentFormValues,
  residentProfilePayload,
  residentReloadSummary,
  validateResidentDates,
  validateResidentIdNumber,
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

test('E-06: tóm tắt sau khi tải lại phân biệt cư dân đang ở, đã chuyển đi và không tìm thấy', () => {
  assert.deepEqual(residentReloadSummary(null), {
    available: false,
    message: 'Đã tải dữ liệu mới nhưng không còn tìm thấy cư dân này trong căn hộ.',
  })

  assert.deepEqual(residentReloadSummary({
    ...baseResident,
    status: 'MOVED_OUT',
    movedOutOn: '2026-12-12',
  }), {
    available: false,
    message: 'Đã tải dữ liệu mới: cư dân Nguyễn Văn A đã chuyển đi ngày 12/12/2026, không thể lưu thay đổi nữa.',
  })

  assert.deepEqual(residentReloadSummary({
    ...baseResident,
    isHead: true,
    status: 'ACTIVE',
  }), {
    available: true,
    message: 'Đã tải dữ liệu mới: Nguyễn Văn A · Chủ hộ · SĐT: 0900000001. Kiểm tra lại nội dung bạn nhập rồi xác nhận.',
  })

  assert.deepEqual(residentReloadSummary({
    ...baseResident,
    phone: null,
    isHead: false,
    status: 'ACTIVE',
  }), {
    available: true,
    message: 'Đã tải dữ liệu mới: Nguyễn Văn A · Không phải chủ hộ · Chưa có SĐT. Kiểm tra lại nội dung bạn nhập rồi xác nhận.',
  })
})

test('F-14: tải lại khi đang đặt hoặc bỏ chủ hộ thì chặn nếu không còn gì để đổi', () => {
  const active = { ...baseResident, status: 'ACTIVE' }
  assert.deepEqual(residentReloadSummary({ ...active, isHead: false }, false), {
    available: false,
    message: 'Đã tải dữ liệu mới: Nguyễn Văn A hiện không phải chủ hộ, không còn gì để đổi.',
  })
  assert.deepEqual(residentReloadSummary({ ...active, isHead: true }, true), {
    available: false,
    message: 'Đã tải dữ liệu mới: Nguyễn Văn A đã là chủ hộ, không còn gì để đổi.',
  })
  assert.equal(residentReloadSummary({ ...active, isHead: true }, false).available, true)
  assert.equal(residentReloadSummary({ ...active, isHead: false }, true).available, true)
  assert.match(residentReloadSummary({ ...active, status: 'MOVED_OUT' }, false).message, /đã chuyển đi/)
})

test('F-15: sau khi tải lại, ô chưa sửa lấy giá trị mới, ô đã sửa giữ nguyên', () => {
  const opened = { ...baseResident, isHead: true, phone: null }
  const fresh = { ...baseResident, isHead: false, phone: '0911111111', relationship: 'Bố' }
  const form = { ...residentFormValues(opened), fullName: 'Nguyễn Văn An', relationship: 'Vợ', idNumber: '001090000002' }

  const next = residentFormAfterReload(form, opened, fresh)

  assert.deepEqual(next, {
    ...residentFormValues(fresh), fullName: 'Nguyễn Văn An', relationship: 'Vợ', idNumber: '001090000002',
  })
  assert.deepEqual(residentEditPatch(next, fresh), {
    fullName: 'Nguyễn Văn An', relationship: 'Vợ', idNumber: '001090000002',
  })
})

test('F-01: từ chối CCCD 13 số, chấp nhận 12 số có khoảng trắng hai đầu và giữ nguyên khi trống', () => {
  assert.equal(validateResidentIdNumber('9001090000012'), 'Số CCCD gồm đúng 12 chữ số.')
  assert.equal(validateResidentIdNumber('  9001090000012  '), 'Số CCCD gồm đúng 12 chữ số.')
  assert.equal(validateResidentIdNumber('00109000008'), 'Số CCCD gồm đúng 12 chữ số.')
  assert.equal(validateResidentIdNumber('  001090000088  '), '')
  assert.equal(validateResidentIdNumber(''), '')
  assert.equal(validateResidentIdNumber('   '), '')
})

test('QĐ-V2-10: form sửa mở với ngày chuyển đến đang lưu và chỉ gửi khi đổi', () => {
  const resident = { ...baseResident, movedInOn: '2026-12-21' }
  const form = residentFormValues(resident)
  assert.equal(form.movedInOn, '2026-12-21')
  assert.deepEqual(residentEditPatch(form, resident), {})
  assert.deepEqual(residentEditPatch({ ...form, movedInOn: '2020-05-01' }, resident), { movedInOn: '2020-05-01' })
  assert.deepEqual(residentEditPatch(residentFormValues({ ...resident, movedInOn: null }),
    { ...resident, movedInOn: null }), {})
})

test('QĐ-V2-10: kiểm ngày chuyển đến khi sửa', () => {
  const resident = { ...baseResident, movedInOn: '2026-12-01' }
  const check = (movedInOn) => validateResidentDates({ ...residentFormValues(resident), movedInOn }, 'edit', resident, '2026-12-21')
  assert.equal(check('2026-12-22'), 'Ngày chuyển đến không được sau hôm nay.')
  assert.equal(check(''), 'Vui lòng chọn ngày chuyển đến.')
  assert.equal(check('2020-05-01'), '')
  assert.equal(validateResidentDates(residentFormValues({ ...resident, movedInOn: null }), 'edit',
    { ...resident, movedInOn: null }, '2026-12-21'), '')
})
