// QĐ-03 / QĐ-V2-03 / QĐ-V2-04: CCCD 4 số cuối, ràng buộc ngày và PATCH chỉ gửi trường thay đổi.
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

// B-09: chỉ gửi trường thực sự đổi so với bản ghi lúc mở form; xóa giá trị gửi null.
export function residentEditPatch(form, resident) {
  const patch = {}
  const fullName = form.fullName.trim()
  if (fullName !== (resident?.fullName ?? '').trim()) {
    patch.fullName = fullName
  }
  const phone = form.phone.trim() || null
  if (phone !== (resident?.phone?.trim() || null)) {
    patch.phone = phone
  }
  const isHead = Boolean(form.isHead)
  if (isHead !== Boolean(resident?.isHead)) {
    patch.isHead = isHead
  }
  const gender = form.gender || null
  if (gender !== (resident?.gender || null)) {
    patch.gender = gender
  }
  const dateOfBirth = form.dateOfBirth || null
  if (dateOfBirth !== (resident?.dateOfBirth || null)) {
    patch.dateOfBirth = dateOfBirth
  }
  const relationship = form.relationship.trim() || null
  if (relationship !== (resident?.relationship?.trim() || null)) {
    patch.relationship = relationship
  }
  const idNumber = form.idNumber.trim()
  if (idNumber) {
    patch.idNumber = idNumber
  }
  return patch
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
