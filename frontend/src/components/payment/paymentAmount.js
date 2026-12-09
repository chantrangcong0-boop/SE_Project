import { money } from '../billingPresentation.js'

// Draft Sprint 3 payment form rules (docs: PR #18 BR-S3-03/04). Amounts are exact digit strings and are
// compared with BigInt, never as floating point.
const MAX_DIGITS = 30
const REQUEST_ID_PREFIX = 'req-'

const reject = (code, message) => ({ ok: false, code, message })

export function validatePaymentAmount(input, remainingVndExact) {
  if (typeof remainingVndExact !== 'string' || !/^\d{1,30}$/.test(remainingVndExact)) {
    return reject('REMAINING_UNAVAILABLE', 'Chưa có số còn nợ hợp lệ của khoản này. Hãy tải lại dữ liệu.')
  }
  const text = typeof input === 'string' ? input.trim() : ''
  if (!text) return reject('EMPTY', 'Nhập số tiền cần thu.')
  if (text.startsWith('-')) return reject('NEGATIVE', 'Số tiền không được âm.')
  if (!/^\d+$/.test(text)) {
    return reject('INVALID_FORMAT', 'Chỉ nhập chữ số nguyên đồng, không dùng dấu chấm, dấu phẩy hay phần lẻ.')
  }
  const digits = text.replace(/^0+(?=\d)/, '')
  if (digits === '0') return reject('NOT_POSITIVE', 'Số tiền phải lớn hơn 0.')
  if (BigInt(remainingVndExact) === 0n) return reject('NOTHING_OWED', 'Khoản này đã thu đủ, không thể ghi thêm.')
  if (digits.length > MAX_DIGITS || BigInt(digits) > BigInt(remainingVndExact)) {
    return reject('EXCEEDS_REMAINING', `Số tiền vượt số còn nợ. Nhập tối đa ${money(remainingVndExact)}.`)
  }
  return { ok: true, amountVndExact: digits }
}

export function newPaymentRequestId(cryptoApi = globalThis.crypto) {
  if (typeof cryptoApi?.randomUUID === 'function') return REQUEST_ID_PREFIX + cryptoApi.randomUUID()
  if (typeof cryptoApi?.getRandomValues === 'function') {
    const bytes = cryptoApi.getRandomValues(new Uint8Array(16))
    return REQUEST_ID_PREFIX + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  }
  throw new Error('Trình duyệt không hỗ trợ tạo mã yêu cầu ngẫu nhiên.')
}

// One confirmed payment keeps one request id. A retry of the same amount after an unknown or conflicting
// outcome reuses the id so the server can recognise the repeat; any other confirmation gets a fresh id.
export function startPaymentAttempt(previous, amountVndExact, makeId = newPaymentRequestId) {
  if (previous?.unresolved && previous.amountVndExact === amountVndExact) return previous
  return { amountVndExact, clientRequestId: makeId(), unresolved: false }
}

// Only a definite 4xx rejection (other than 409) proves the payment was not recorded.
export function isUnresolvedFailure(error) {
  const status = error?.status
  return !(Number.isInteger(status) && status >= 400 && status < 500) || status === 409
}
