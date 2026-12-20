import assert from 'node:assert/strict'
import test from 'node:test'
import { ApiError } from './auth.js'
import { errorPresentation } from './errorPresentation.js'

function validationError(field) {
  return new ApiError(400, { code: 'VALIDATION_ERROR', field, message: 'private-internal-marker' })
}

test('resident validation errors identify the field without exposing server text', () => {
  const fields = {
    dateOfBirth: /ngày sinh.*1900.*hôm nay/i,
    movedInOn: /ngày chuyển đến/i,
    movedOutOn: /ngày chuyển đi/i,
    fullName: /họ tên/i,
    phone: /số điện thoại/i,
    gender: /giới tính/i,
    idNumber: /CCCD/,
    relationship: /quan hệ với chủ hộ/i,
    isHead: /chủ hộ/i,
    residentId: /cư dân/i,
  }

  for (const [field, label] of Object.entries(fields)) {
    const { message, retry } = errorPresentation(validationError(field))
    assert.match(message, label, field)
    assert.doesNotMatch(message, /mã căn hộ|private-internal-marker/i)
    assert.equal(retry, false)
  }
})

test('a missing or unfamiliar validation field gets a neutral message', () => {
  for (const field of [undefined, 'unknownField', 'constructor']) {
    const { message } = errorPresentation(validationError(field))
    assert.equal(message, 'Vui lòng kiểm tra lại thông tin đã nhập.')
  }
})

test('login and apartment errors keep their own validation guidance', () => {
  assert.match(errorPresentation(validationError('username'), { login: true }).message, /tài khoản và mật khẩu/)
  assert.match(errorPresentation(validationError('code')).message, /mã căn hộ.*32/)
  assert.match(errorPresentation(validationError('apartmentId')).message, /ID/)
  assert.match(errorPresentation(validationError('areaM2')).message, /diện tích.*m²/)
})

test('E-05: STALE_DATA asks to reload, for every form that saves with a version', () => {
  const stale = errorPresentation(new ApiError(409, { code: 'STALE_DATA', message: 'private-internal-marker' }))
  assert.equal(stale.stale, true)
  assert.equal(stale.retry, false)
  assert.equal(stale.message, 'Dữ liệu đã được người khác thay đổi. Vui lòng tải lại trước khi lưu.')
  assert.match(errorPresentation(validationError('version')).message, /tải lại/i)
})
