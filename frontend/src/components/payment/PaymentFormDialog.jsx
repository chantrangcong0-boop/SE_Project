import { useEffect, useId, useRef, useState } from 'react'
import { authSession } from '../../auth/authSession.js'
import { BillingNotice } from '../BillingFields.jsx'
import { money } from '../billingPresentation.js'
import {
  isAlreadyRecorded, isOverBalance, isUnresolvedFailure, PAYMENT_METHODS, paymentAttempts, validatePaymentAmount,
  validatePaymentMethod,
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
  const methodSelect = useRef(null)
  const closeButton = useRef(null)
  const inFlight = useRef(null)
  const [amount, setAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [problem, setProblem] = useState(null)
  const [methodProblem, setMethodProblem] = useState(null)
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
    setMethodProblem(null)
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
    const chosen = validatePaymentMethod(paymentMethod)
    setProblem(checked.ok ? null : checked)
    setMethodProblem(chosen.ok ? null : chosen)
    setFailure(null)
    if (!checked.ok || !chosen.ok) {
      const firstInvalid = checked.ok ? methodSelect : input
      firstInvalid.current?.focus()
      return
    }
    const controller = new AbortController()
    inFlight.current = controller
    setPending(true)
    const target = receivable
    let current = null
    try {
      current = paymentAttempts.start(target, checked.amountVndExact, authSession.getSnapshot().user?.id)
      await onSubmit({
        amountVndExact: current.amountVndExact,
        paymentMethod,
        clientRequestId: current.clientRequestId,
        signal: controller.signal,
      })
      paymentAttempts.finish(current)
      if (controller.signal.aborted) return
      closeDialog()
    } catch (error) {
      if (current) paymentAttempts.finish(current, error)
      if (controller.signal.aborted) return
      // A 400 that names one of the two fields is shown under it; anything else keeps the general notice.
      if (error?.status === 400 && error.field === 'paymentMethod') setMethodProblem({ message: error.message })
      else if (error?.status === 400 && error.field === 'amountVndExact') setProblem({ message: error.message })
      else setFailure(error)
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
      {receivable && <form onSubmit={submit} noValidate>
        <h2 id={`${ids}-title`}>Ghi nhận thu tiền</h2>
        <dl className="billing-detail">
          <dt>Căn hộ</dt><dd className="billing-code">{receivable.apartmentCode}</dd>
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
          <small id={`${ids}-hint`}>Ví dụ 190000 hoặc 190.000. Không vượt số còn nợ.</small>
          {problem && <span className="field-error" id={`${ids}-problem`} role="alert">{problem.message}</span>}
        </div>
        <div className="input-group billing-field">
          <label htmlFor={`${ids}-method`}>Phương thức thanh toán</label>
          <select id={`${ids}-method`} ref={methodSelect} name="paymentMethod" required value={paymentMethod}
            disabled={pending || recorded} aria-invalid={methodProblem ? true : undefined}
            aria-describedby={methodProblem ? `${ids}-method-problem` : undefined}
            onChange={(event) => { setPaymentMethod(event.target.value); setMethodProblem(null) }}>
            <option value="" disabled>Chọn phương thức</option>
            {PAYMENT_METHODS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          {methodProblem && <span className="field-error" id={`${ids}-method-problem`} role="alert">
            {methodProblem.message}
          </span>}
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
