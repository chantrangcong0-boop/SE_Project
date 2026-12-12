import { useEffect, useId, useRef, useState } from 'react'
import { voidPayment } from '../../api/paymentReadApi.js'
import { BillingNotice } from '../BillingFields.jsx'
import { money } from '../billingPresentation.js'
import { isAlreadyVoided, isVoidOutcomeUnknown, validateVoidReason } from './paymentVoid.js'

// Mounted only while one payment is being voided, so its fields start empty every time.
// onVoided: the server confirmed. onStale: the screen behind may no longer match the server.
export function VoidPaymentDialog({ payment, onClose, onVoided, onStale, sendVoid = voidPayment }) {
  const ids = useId()
  const dialog = useRef(null)
  const reasonBox = useRef(null)
  const inFlight = useRef(false)
  const [reason, setReason] = useState('')
  const [problem, setProblem] = useState('')
  const [failure, setFailure] = useState(null)
  const [pending, setPending] = useState(false)
  const alreadyVoided = isAlreadyVoided(failure)

  useEffect(() => { if (!dialog.current.open) dialog.current.showModal() }, [])

  async function submit(event) {
    event.preventDefault()
    if (inFlight.current) return
    const checked = validateVoidReason(reason)
    if (!checked.ok) {
      setProblem(checked.message)
      reasonBox.current.focus()
      return
    }
    setProblem('')
    setFailure(null)
    inFlight.current = true
    setPending(true)
    try {
      // No abort signal: cancelling in the browser would not undo a void the server already stored.
      await sendVoid(payment.paymentId, checked.reason)
      onVoided(payment)
      dialog.current?.close()
    } catch (error) {
      if (error?.status === 400 && error.field === 'reason') setProblem(error.message)
      else setFailure(error)
      if (isAlreadyVoided(error) || isVoidOutcomeUnknown(error)) onStale()
    } finally {
      inFlight.current = false
      setPending(false)
    }
  }

  return (
    <dialog ref={dialog} className="billing-dialog" aria-labelledby={`${ids}-title`} onClose={onClose}
      onCancel={(event) => { if (inFlight.current) event.preventDefault() }}>
      <form onSubmit={submit} noValidate>
        <h2 id={`${ids}-title`}>Hủy lần thu</h2>
        <p>
          Biên nhận {payment.receiptCode} · {money(payment.paymentAmountVndExact)}. Lần thu đã hủy vẫn nằm trong
          lịch sử và không khôi phục được.
        </p>
        <div className="input-group billing-field">
          <label htmlFor={`${ids}-reason`}>Lý do hủy</label>
          <textarea id={`${ids}-reason`} ref={reasonBox} name="reason" rows={3} autoFocus required value={reason}
            disabled={pending || alreadyVoided} aria-invalid={problem ? true : undefined}
            aria-describedby={problem ? `${ids}-problem` : undefined}
            onChange={(event) => { setReason(event.target.value); setProblem('') }} />
          {problem && <span className="field-error" id={`${ids}-problem`} role="alert">{problem}</span>}
        </div>
        {failure && <BillingNotice error={failure} />}
        {failure && isVoidOutcomeUnknown(failure) && <p>
          Chưa chắc lần thu đã được hủy. Hãy đóng hộp này và kiểm lại lịch sử trước khi thử lại.
        </p>}
        <div className="billing-actions">
          <button type="button" className="button button--secondary" disabled={pending}
            onClick={() => dialog.current.close()}>Đóng</button>
          {!alreadyVoided && <button type="submit" className="button button--danger" disabled={pending}>
            {pending ? 'Đang hủy…' : 'Xác nhận hủy lần thu'}
          </button>}
        </div>
      </form>
    </dialog>
  )
}
