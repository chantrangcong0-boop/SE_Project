function isCodeWhitespace(codePoint) {
  return (codePoint >= 0x1c && codePoint <= 0x1f)
    || String.fromCodePoint(codePoint).trim() === ''
}

export function normalizeApartmentCode(value) {
  const source = String(value ?? '')
  let start = 0
  let end = source.length
  while (start < end) {
    const codePoint = source.codePointAt(start)
    if (!isCodeWhitespace(codePoint)) break
    start += String.fromCodePoint(codePoint).length
  }
  while (start < end) {
    const codePoint = source.codePointAt(end - 1)
    if (!isCodeWhitespace(codePoint)) break
    end -= String.fromCodePoint(codePoint).length
  }
  return source.slice(start, end).toUpperCase()
}

export function apartmentCodeValidationMessage(value) {
  return normalizeApartmentCode(value).length > 32
    ? 'Mã căn hộ tối đa 32 ký tự sau khi bỏ khoảng trắng đầu/cuối.'
    : ''
}
