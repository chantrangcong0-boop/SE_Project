import { useEffect, useId, useRef, useState } from 'react'
import { BillingNotice } from '../BillingFields.jsx'
import { money } from '../billingPresentation.js'
import { isUnresolvedFailure, startPaymentAttempt, validatePaymentAmount } from './paymentAmount.js'

// Draft Sprint 3 payment form (task 3.1.3.a). It records nothing itself and is not wired to any page or
// endpoint yet: the caller shows it only for an accountant, passes balances shaped like the draft read
// response, and sends the payment in `onSubmit({ amountVndExact, clientRequestId, signal })`. The promise
// it returns decides the outcome. Field names and rules follow the pending Sprint 3 drafts, not a final contract.
//
// receivable: { apartmentCode, periodCode, feeCode, receivableAmountVndExact, paidVndExact, remainingVndExact }
export function PaymentFormDialog({ receivable, open, onClose, onSubmit }) {
  const ids = useId()
  const dialog = useRef(null)
  const input = useRef(null)
  const inFlight = useRef(null)
  const attempt = useRef(null)
  const [amount, setAmount] = useState('')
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
        clientRequestId: current.clientRequestId,
        signal: controller.signal,
      })
      if (controller.signal.aborted) return
      attempt.current = null
      closeDialog()
    } catch (error) {
      if (controller.signal.aborted) return
      attempt.current = current && isUnresolvedFailure(error) ? { ...current, unresolved: true } : null
      setFailure(error)
    } finally {
      inFlight.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <dialog ref={dialog} className="billing-dialog" aria-labelledby={receivable ? `${ids}-title` : undefined}
      onClose={handleClose}
      onCancel={(event) => { if (inFlight.current) event.preventDefault() }}>
      {receivable && <form onSubmit={submit} noValidate>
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
            autoFocus value={amount} disabled={pending} aria-invalid={problem ? true : undefined}
            aria-describedby={`${ids}-hint${problem ? ` ${ids}-problem` : ''}`}
            onChange={(event) => { setAmount(event.target.value); setProblem(null) }} />
          <small id={`${ids}-hint`}>Chỉ nhập chữ số, ví dụ 190000. Không vượt số còn nợ.</small>
          {problem && <span className="field-error" id={`${ids}-problem`} role="alert">{problem.message}</span>}
        </div>
        {failure && <BillingNotice error={failure} />}
        {failure && isUnresolvedFailure(failure) && <p>
          Chưa chắc lần thu này đã được ghi. Hãy kiểm lại lịch sử và số còn nợ. Nếu thu lại đúng số tiền này,
          hệ thống dùng lại cùng mã yêu cầu để tránh ghi hai lần.
        </p>}
        <div className="billing-actions">
          <button type="button" className="button button--secondary" disabled={pending}
            onClick={closeDialog}>Hủy</button>
          <button type="submit" className="button button--primary" disabled={pending}>
            {pending ? 'Đang ghi nhận…' : 'Xác nhận thu'}
          </button>
        </div>
      </form>}
    </dialog>
  )
}
