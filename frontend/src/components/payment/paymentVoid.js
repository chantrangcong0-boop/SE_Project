// Voiding a payment: POST /api/v1/payments/{id}/void (docs/sprint-3/payment-api.md). The server keeps the reason
// in a TEXT column, so the limit is counted in UTF-8 bytes rather than characters.
const MAX_REASON_BYTES = 65535

export function validateVoidReason(input) {
  const reason = typeof input === 'string' ? input.trim() : ''
  if (!reason) return { ok: false, code: 'EMPTY', message: 'Nhập lý do hủy lần thu.' }
  if (new TextEncoder().encode(reason).length > MAX_REASON_BYTES) {
    return { ok: false, code: 'TOO_LONG', message: 'Lý do hủy quá dài, hãy viết ngắn hơn.' }
  }
  return { ok: true, reason }
}

export function isAlreadyVoided(error) {
  return error?.status === 409 && error?.code === 'PAYMENT_ALREADY_VOIDED'
}

// After a network error, a 5xx or an unreadable reply the void may or may not have been stored.
export function isVoidOutcomeUnknown(error) {
  const status = error?.status
  return !Number.isInteger(status) || status < 400 || status >= 500
}
