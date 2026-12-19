// QĐ-03 / QĐ-V2-03 / QĐ-V2-04: CCCD 4 số cuối và ràng buộc ngày cư dân theo giờ Việt Nam.
export const MIN_DATE_OF_BIRTH = '1900-01-01'

export function maskedIdNumber(value) {
  return value ? '•'.repeat(8) + value.slice(-4) : ''
}

export function editIdNumberHint(value) {
  return value ? `Hiện tại: ${'•'.repeat(4) + value.slice(-4)}, để trống nếu giữ nguyên` : ''
}

export function residentProfilePayload(form, mode = 'create') {
  const payload = {
    gender: form.gender || null,
    dateOfBirth: form.dateOfBirth || null,
    relationship: form.relationship.trim() || null,
  }
  const idNumber = form.idNumber.trim()
  if (mode === 'create') {
    payload.idNumber = idNumber || null
  } else if (idNumber) {
    payload.idNumber = idNumber
  }
  return payload
}

export function validateResidentDates(form, mode, resident, current) {
  if ((mode === 'create' || mode === 'edit') && form.dateOfBirth) {
    if (form.dateOfBirth < MIN_DATE_OF_BIRTH || form.dateOfBirth > current) {
      return 'Ngày sinh phải từ năm 1900 đến hôm nay.'
    }
  }
  if (mode === 'create' && form.movedInOn && form.movedInOn > current) {
    return 'Ngày chuyển đến không được sau hôm nay.'
  }
  if (mode === 'move-out') {
    if (!form.movedOutOn) {
      return 'Vui lòng chọn ngày chuyển đi.'
    }
    if (resident?.movedInOn && form.movedOutOn < resident.movedInOn) {
      return 'Ngày chuyển đi không được trước ngày chuyển đến.'
    }
    if (form.movedOutOn > current) {
      return 'Ngày chuyển đi không được sau hôm nay.'
    }
  }
  return ''
}
