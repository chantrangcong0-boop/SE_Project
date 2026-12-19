// QĐ-03 / QĐ-V2-03: chỉ hiển thị 4 số cuối CCCD; form sửa để trống là giữ nguyên CCCD cũ.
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
