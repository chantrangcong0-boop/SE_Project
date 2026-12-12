import { useEffect, useId, useRef, useState } from 'react'
import { BillingNotice } from '../BillingFields.jsx'
import { money } from '../billingPresentation.js'
import {
  isAlreadyRecorded, isOverBalance, isUnresolvedFailure, settleAttempt, startPaymentAttempt, validatePaymentAmount,
} from './paymentAmount.js'

// ReceivablesPage submits the accountant's payment and resolves only after the server confirms it.
// When the API answers 409 DUPLICATE_PAYMENT_REQUEST (an earlier try was recorded) or 409
// PAYMENT_EXCEEDS_BALANCE, the caller should reload the balances before rethrowing so `receivable` is fresh.
//
// receivable: { apartmentCode, periodCode, feeCode, receivableAmountVndExact, paidVndExact, remainingVndExact }
export function PaymentFormDialog({ receivable, open, onClose, onSubmit }) {
  const ids = useId()
  const dialog = useRef(null)
  const input = useRef(null)
  const closeButton = useRef(null)
  const inFlight = useRef(null)
  const attempt = useRef(null)
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [problem, setProblem] = useState(null)
  const [failure, setFailure] = useState(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    const element = dialog.current
    if (open && receivable && !element.open) element.showModal()
    else if (!open && element.open) element.close()
  }, [open, receivable])
  useEffect(() => () => inFlight.current?.abort(), [])

  function handleClose() {
    if (dialog.current?.open) return // A stale close event arriving after the dialog was opened again.
    setAmount('')
    setPaymentMethod('')
    setProblem(null)
    setFailure(null)
    onClose?.()
  }

  function closeDialog() {
    dialog.current.close()
    handleClose()
  }

  async function submit(event) {
    event.preventDefault()
    if (inFlight.current) return
    const checked = validatePaymentAmount(amount, receivable.remainingVndExact)
    if (!checked.ok) {
      setProblem(checked)
      setFailure(null)
      input.current?.focus()
      return
    }
    setProblem(null)
    setFailure(null)
    const controller = new AbortController()
    inFlight.current = controller
    setPending(true)
    let current = null
    try {
      current = startPaymentAttempt(attempt.current, checked.amountVndExact)
      attempt.current = current
      await onSubmit({
        amountVndExact: current.amountVndExact,
        paymentMethod,
        clientRequestId: current.clientRequestId,
        signal: controller.signal,
      })
      if (controller.signal.aborted) return
      attempt.current = null
      closeDialog()
    } catch (error) {
      if (controller.signal.aborted) return
      attempt.current = settleAttempt(current, error)
      setFailure(error)
    } finally {
      inFlight.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  const recorded = isAlreadyRecorded(failure)
  const unresolved = !!failure && isUnresolvedFailure(failure)
  // The submit button disappears once a duplicate shows the payment is already recorded; keep keyboard focus.
  useEffect(() => { if (recorded) closeButton.current?.focus() }, [recorded])

  return (
    <dialog ref={dialog} className="billing-dialog" aria-labelledby={receivable ? `${ids}-title` : undefined}
      onClose={handleClose}
      onCancel={(event) => { if (inFlight.current) event.preventDefault() }}>
      {receivable && <form onSubmit={submit}>
        <h2 id={`${ids}-title`}>Ghi nhận thu tiền</h2>
        <dl className="billing-detail">
          <dt>Căn hộ</dt><dd>{receivable.apartmentCode}</dd>
          <dt>Kỳ · Loại phí</dt><dd>{receivable.periodCode} · {receivable.feeCode}</dd>
          <dt>Phải thu</dt><dd>{money(receivable.receivableAmountVndExact)}</dd>
          <dt>Đã thu</dt><dd>{money(receivable.paidVndExact)}</dd>
          <dt>Còn nợ</dt><dd><strong>{money(receivable.remainingVndExact)}</strong></dd>
        </dl>
        <div className="input-group billing-field">
          <label htmlFor={`${ids}-amount`}>Số tiền thu (đồng)</label>
          <input id={`${ids}-amount`} ref={input} name="amount" type="text" inputMode="numeric" autoComplete="off"
            autoFocus value={amount} disabled={pending || recorded} aria-invalid={problem ? true : undefined}
            aria-describedby={`${ids}-hint${problem ? ` ${ids}-problem` : ''}`}
            onChange={(event) => { setAmount(event.target.value); setProblem(null) }} />
          <small id={`${ids}-hint`}>Chỉ nhập chữ số, ví dụ 190000. Không vượt số còn nợ.</small>
          {problem && <span className="field-error" id={`${ids}-problem`} role="alert">{problem.message}</span>}
        </div>
        <div className="input-group billing-field">
          <label htmlFor={`${ids}-method`}>Phương thức thanh toán</label>
          <select id={`${ids}-method`} name="paymentMethod" required value={paymentMethod}
            disabled={pending || recorded} onChange={(event) => setPaymentMethod(event.target.value)}>
            <option value="" disabled>Chọn phương thức</option>
            <option value="CASH">Tiền mặt</option>
            <option value="TRANSFER">Chuyển khoản</option>
          </select>
        </div>
        {recorded
          ? <BillingNotice>Lần thu này đã được ghi trước đó. Đừng thu lại: hãy tải lại số dư và lịch sử để xem biên nhận.</BillingNotice>
          : failure && <BillingNotice error={failure} />}
        {unresolved && <p>
          Chưa chắc lần thu này đã được ghi. Hãy kiểm lại lịch sử và số còn nợ. Nếu thu lại đúng số tiền này,
          hệ thống dùng lại cùng mã yêu cầu để tránh ghi hai lần.
        </p>}
        {isOverBalance(failure) && <p>
          Chưa có khoản nào được ghi. Số còn nợ có thể vừa thay đổi, hãy kiểm tra lại số còn nợ rồi nhập lại.
        </p>}
        <div className="billing-actions">
          {recorded
            ? <button type="button" ref={closeButton} className="button button--primary" onClick={closeDialog}>Đóng</button>
            : <>
              <button type="button" className="button button--secondary" disabled={pending}
                onClick={closeDialog}>Hủy</button>
              <button type="submit" className="button button--primary" disabled={pending}>
                {pending ? 'Đang ghi nhận…' : 'Xác nhận thu'}
              </button>
            </>}
        </div>
      </form>}
    </dialog>
  )
}
