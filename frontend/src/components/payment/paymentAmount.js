import { parseVndInput } from '../../utils/vndInput.js'
import { money } from '../billingPresentation.js'

// Draft Sprint 3 payment form rules (docs: PR #18 BR-S3-03/04). Amounts are exact digit strings and are
// compared with BigInt, never as floating point. The 18 digit limit is the DECIMAL(18,0) money column that
// the write API accepts (`amountVndExact` matches [1-9][0-9]{0,17}, docs/sprint-3/payment-api.md).
const MAX_DIGITS = 18
const REQUEST_ID_PREFIX = 'req-'
// Error codes of POST /api/v1/receivables/{id}/payments, both returned with HTTP 409.
const DUPLICATE_REQUEST = 'DUPLICATE_PAYMENT_REQUEST'
const EXCEEDS_BALANCE = 'PAYMENT_EXCEEDS_BALANCE'

const reject = (code, message) => ({ ok: false, code, message })

export function validatePaymentAmount(input, remainingVndExact) {
  if (typeof remainingVndExact !== 'string' || !new RegExp(`^\\d{1,${MAX_DIGITS}}$`).test(remainingVndExact)) {
    return reject('REMAINING_UNAVAILABLE', 'Chưa có số còn nợ hợp lệ của khoản này. Hãy tải lại dữ liệu.')
  }
  const text = typeof input === 'string' ? input.trim() : ''
  if (!text) return reject('EMPTY', 'Nhập số tiền cần thu.')
  if (text.startsWith('-')) return reject('NEGATIVE', 'Số tiền không được âm.')
  const parsed = parseVndInput(text)
  if (parsed === null) {
    return reject('INVALID_FORMAT', 'Nhập số nguyên đồng, ví dụ 500000 hoặc 500.000. Không dùng dấu phẩy hay phần lẻ.')
  }
  const digits = parsed.replace(/^0+(?=\d)/, '')
  if (digits === '0') return reject('NOT_POSITIVE', 'Số tiền phải lớn hơn 0.')
  if (BigInt(remainingVndExact) === 0n) return reject('NOTHING_OWED', 'Khoản này đã thu đủ, không thể ghi thêm.')
  if (digits.length > MAX_DIGITS || BigInt(digits) > BigInt(remainingVndExact)) {
    return reject('EXCEEDS_REMAINING', `Số tiền vượt số còn nợ. Nhập tối đa ${money(remainingVndExact)}.`)
  }
  return { ok: true, amountVndExact: digits }
}

export const PAYMENT_METHODS = [['CASH', 'Tiền mặt'], ['TRANSFER', 'Chuyển khoản']]

export const paymentMethodLabel = (code) => PAYMENT_METHODS.find(([value]) => value === code)?.[1] ?? '—'

export function validatePaymentMethod(input) {
  return PAYMENT_METHODS.some(([value]) => value === input)
    ? { ok: true, paymentMethod: input }
    : reject('METHOD_REQUIRED', 'Chọn phương thức thanh toán.')
}

export function newPaymentRequestId(cryptoApi = globalThis.crypto) {
  if (typeof cryptoApi?.randomUUID === 'function') return REQUEST_ID_PREFIX + cryptoApi.randomUUID()
  if (typeof cryptoApi?.getRandomValues === 'function') {
    const bytes = cryptoApi.getRandomValues(new Uint8Array(16))
    return REQUEST_ID_PREFIX + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  }
  throw new Error('Trình duyệt không hỗ trợ tạo mã yêu cầu ngẫu nhiên.')
}

// One confirmed payment keeps one request id. A retry of the same amount after an unknown outcome reuses the
// id so the server can recognise the repeat; any other confirmation gets a fresh id.
export function startPaymentAttempt(previous, amountVndExact, makeId = newPaymentRequestId) {
  if (previous?.unresolved && previous.amountVndExact === amountVndExact) return previous
  return { amountVndExact, clientRequestId: makeId(), unresolved: false }
}

// What to remember after a failed send: keep the attempt (same id on a same-amount retry) only while the
// outcome is unknown. A known outcome, recorded or not, ends the attempt so the next confirmation is new.
export function settleAttempt(attempt, error) {
  return attempt && isUnresolvedFailure(error) ? { ...attempt, unresolved: true } : null
}

// Sends whose outcome is unknown, kept per user, receivable and amount: paying another receivable, closing the
// dialog, leaving the page or logging in again must not give the retry a new id, and another user never takes it
// over. A send counts as unknown from the moment it starts, so one that is aborted midway is remembered too; only
// success or a definite refusal forgets it. A 401 is not one: the server rejects the session before it looks at the
// payment, so it says nothing about an earlier try.
export function createPaymentAttempts(makeId = newPaymentRequestId) {
  const unknown = new Map()
  return {
    start({ apartmentCode, periodCode, feeCode }, amountVndExact, userId) {
      const key = JSON.stringify([userId, apartmentCode, periodCode, feeCode, amountVndExact])
      const attempt = { ...startPaymentAttempt(unknown.get(key), amountVndExact, makeId), unresolved: true, key }
      unknown.set(key, attempt)
      return attempt
    },
    // No error means the server confirmed the payment.
    finish(attempt, error) {
      if (!error || (error.status !== 401 && !settleAttempt(attempt, error))) unknown.delete(attempt.key)
    },
  }
}

// Shared by every payment dialog for as long as the page is loaded, like the session token.
export const paymentAttempts = createPaymentAttempts()

// 409 DUPLICATE_PAYMENT_REQUEST: the server already holds a payment with this request id, so an earlier
// attempt of the same payment went through (typically its response was lost). It must not be sent again.
export function isAlreadyRecorded(error) {
  return error?.status === 409 && error?.code === DUPLICATE_REQUEST
}

// 409 PAYMENT_EXCEEDS_BALANCE: the amount is above what is still owed, so nothing was recorded.
export function isOverBalance(error) {
  return error?.status === 409 && error?.code === EXCEEDS_BALANCE
}

// The outcome is unknown after a network error, a 5xx or a 409 this form does not recognise. Every other 4xx,
// including PAYMENT_EXCEEDS_BALANCE, proves the payment was not recorded; a duplicate proves it was.
export function isUnresolvedFailure(error) {
  const status = error?.status
  if (!Number.isInteger(status) || status < 400 || status >= 500) return true
  return status === 409 && !isOverBalance(error) && !isAlreadyRecorded(error)
}
