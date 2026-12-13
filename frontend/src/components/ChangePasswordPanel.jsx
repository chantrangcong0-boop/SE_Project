import { useEffect, useRef, useState } from 'react'
import { accountApi } from '../api/accountApi.js'
import { authSession } from '../auth/authSession.js'
import { BillingNotice, Field } from './BillingFields.jsx'

// HT3.14: người dùng tự đổi mật khẩu. Thành công thì mọi phiên bị thu hồi và phải đăng nhập lại.
export function ChangePasswordPanel({ onClose, api = accountApi }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)
  const first = useRef(null)
  const inFlight = useRef(false)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  useEffect(() => { first.current?.focus() }, [])

  async function submit(event) {
    event.preventDefault()
    if (inFlight.current) return
    const values = new FormData(event.currentTarget)
    if (values.get('newPassword') !== values.get('confirmPassword')) {
      setError({ status: 400, field: 'confirmPassword', message: 'Mật khẩu nhập lại không khớp.' })
      return
    }
    inFlight.current = true
    setBusy(true)
    setError(null)
    try {
      await api.changeOwnPassword(values.get('currentPassword'), values.get('newPassword'))
      if (mounted.current) setDone(true)
    } catch (failure) {
      if (mounted.current) setError(failure.field === 'password' ? { status: failure.status, code: failure.code, field: 'newPassword', message: failure.message } : failure)
    } finally {
      inFlight.current = false
      if (mounted.current) setBusy(false)
    }
  }

  return (
    <section className="content-card page-container" aria-labelledby="change-password-title">
      <h2 id="change-password-title">Đổi mật khẩu</h2>
      {done ? <>
        <BillingNotice>Đã đổi mật khẩu. Các phiên đăng nhập cũ đã bị thu hồi, vui lòng đăng nhập lại.</BillingNotice>
        <button className="button button--primary" type="button" onClick={authSession.logout}>Đăng nhập lại</button>
      </> : <form className="billing-form" onSubmit={submit}>
        <fieldset className="billing-grid" disabled={busy}>
          <Field label="Mật khẩu hiện tại" name="currentPassword" error={error}>{(props) =>
            <input {...props} ref={first} type="password" required autoComplete="current-password" />}</Field>
          <Field label="Mật khẩu mới (ít nhất 12 ký tự)" name="newPassword" error={error}>{(props) =>
            <input {...props} type="password" required minLength={12} maxLength={72}
              autoComplete="new-password" />}</Field>
          <Field label="Nhập lại mật khẩu mới" name="confirmPassword" error={error}>{(props) =>
            <input {...props} type="password" required minLength={12} maxLength={72} autoComplete="new-password" />}</Field>
        </fieldset>
        {error && <BillingNotice error={error} />}
        <div className="billing-actions">
          <button className="button button--primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Đổi mật khẩu'}</button>
          <button className="button button--secondary" type="button" disabled={busy} onClick={onClose}>Hủy</button>
        </div>
      </form>}
    </section>
  )
}
