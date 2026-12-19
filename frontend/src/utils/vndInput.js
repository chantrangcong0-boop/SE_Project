// Trả về chuỗi chữ số hoặc null nếu sai cú pháp. Mỗi form tự kiểm tra giới hạn số tiền.
export function parseVndInput(input) {
  if (typeof input !== 'string') return null
  const text = input.trim()
  if (/^\d+$/.test(text)) return text
  if (!/^[1-9]\d{0,2}(?:\.\d{3})+$/.test(text)) return null
  return text.replaceAll('.', '')
}
