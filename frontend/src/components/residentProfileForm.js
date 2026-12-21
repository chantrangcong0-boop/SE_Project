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

export function residentFormValues(resident) {
  return {
    fullName: resident?.fullName ?? '',
    phone: resident?.phone ?? '',
    isHead: resident?.isHead ?? false,
    movedOutOn: '',
    gender: resident?.gender ?? '',
    dateOfBirth: resident?.dateOfBirth ?? '',
    idNumber: '',
    relationship: resident?.relationship ?? '',
    movedInOn: resident?.movedInOn ?? '',
  }
}

// F-15: sau khi tải lại, ô người dùng chưa sửa lấy giá trị mới để không gửi đè thay đổi của người khác.
export function residentFormAfterReload(form, opened, fresh) {
  const before = residentFormValues(opened)
  const after = residentFormValues(fresh)
  return Object.fromEntries(Object.entries(form).map(
    ([field, value]) => [field, value === before[field] ? after[field] : value],
  ))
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
  if (form.movedInOn && form.movedInOn !== resident?.movedInOn) {
    patch.movedInOn = form.movedInOn
  }
  return patch
}

export function validateResidentIdNumber(value) {
  const trimmed = String(value ?? '').trim()
  if (trimmed && !/^\d{12}$/.test(trimmed)) {
    return 'Số CCCD gồm đúng 12 chữ số.'
  }
  return ''
}

export function validateResidentDates(form, mode, resident, current) {
  if ((mode === 'create' || mode === 'edit') && form.dateOfBirth) {
    if (form.dateOfBirth < MIN_DATE_OF_BIRTH || form.dateOfBirth > current) {
      return 'Ngày sinh phải từ năm 1900 đến hôm nay.'
    }
  }
  if ((mode === 'create' || mode === 'edit') && form.movedInOn && form.movedInOn > current) {
    return 'Ngày chuyển đến không được sau hôm nay.'
  }
  if (mode === 'edit' && resident?.movedInOn && !form.movedInOn) {
    return 'Vui lòng chọn ngày chuyển đến.'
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

function dayLabel(value) {
  return value ? value.split('-').reverse().join('/') : ''
}

// QĐ-V2-07 · E-06: tóm tắt trạng thái mới nhất sau khi tải lại khi gặp STALE_DATA.
// F-14: headTarget là trạng thái mà nút Đặt/Bỏ chủ hộ muốn đổi thành, bỏ trống ở các form khác.
export function residentReloadSummary(fresh, headTarget) {
  if (!fresh) {
    return {
      available: false,
      message: 'Đã tải dữ liệu mới nhưng không còn tìm thấy cư dân này trong căn hộ.',
    }
  }
  if (fresh.status === 'MOVED_OUT') {
    const onDate = fresh.movedOutOn ? ' ngày ' + dayLabel(fresh.movedOutOn) : ''
    return {
      available: false,
      message: `Đã tải dữ liệu mới: cư dân ${fresh.fullName} đã chuyển đi${onDate}, không thể lưu thay đổi nữa.`,
    }
  }
  if (headTarget !== undefined && Boolean(fresh.isHead) === headTarget) {
    return {
      available: false,
      message: `Đã tải dữ liệu mới: ${fresh.fullName} ${headTarget ? 'đã là' : 'hiện không phải'} chủ hộ, không còn gì để đổi.`,
    }
  }
  const parts = [
    fresh.fullName,
    fresh.isHead ? 'Chủ hộ' : 'Không phải chủ hộ',
    fresh.phone ? 'SĐT: ' + fresh.phone : 'Chưa có SĐT',
  ]
  return {
    available: true,
    message: `Đã tải dữ liệu mới: ${parts.join(' · ')}. Kiểm tra lại nội dung bạn nhập rồi xác nhận.`,
  }
}
