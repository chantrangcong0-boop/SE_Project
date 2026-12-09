import { money } from '../billingPresentation.js'

// Helpers for showing balances and offering "Ghi thu" on the receivables page (task 3.1.3.b).
// `balances` are the rows of GET /api/v1/receivables/balances (docs/sprint-3/payment-read-api.md, v0).

export const paymentStatusLabels = {
  UNPAID: 'Chưa thanh toán',
  PARTIALLY_PAID: 'Thanh toán một phần',
  PAID: 'Đã thanh toán đủ',
}

export function indexBalances(balances) {
  return new Map((balances ?? []).map((balance) => [balance.receivableId, balance]))
}

// Only an accountant records payments (the API answers 403 to BQL); hiding the button is a convenience, not the check.
export function canRecordPayment(role, balance) {
  return role === 'ACCOUNTANT' && !!balance && BigInt(balance.remainingVndExact) > 0n
}

export function paymentReceivable(balance) {
  const { apartmentCode, periodCode, feeCode, receivableAmountVndExact, paidVndExact, remainingVndExact } = balance
  return { apartmentCode, periodCode, feeCode, receivableAmountVndExact, paidVndExact, remainingVndExact }
}

export function paymentStatusText(balance, loading) {
  if (balance) return paymentStatusLabels[balance.paymentStatus]
  return loading ? 'Đang tải…' : 'Chưa rõ'
}

// `result` is the 201 reply; its numbers are the server's, so they are shown rather than recomputed here.
export function paymentSuccessMessage(result, balance) {
  return `Đã ghi thu ${money(result.paymentAmountVndExact)} cho ${balance.apartmentCode} · ${balance.feeCode}. `
    + `Còn nợ ${money(result.remainingVndExact)}. Mã biên nhận ${result.receiptCode}.`
}
