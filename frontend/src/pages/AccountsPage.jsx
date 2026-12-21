import { useEffect, useRef, useState } from 'react'
import { accountApi } from '../api/accountApi.js'
import { authSession, roleLabels } from '../auth/authSession.js'
import { BillingNotice, DataState, Field } from '../components/BillingFields.jsx'
import './AccountsPage.css'

function AccountForm({ editor, busy, refreshing, error, onSave, onCancel }) {
  const firstField = useRef(null)
  useEffect(() => { firstField.current?.focus() }, [])
  function submit(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    onSave(editor.user
      ? { password: values.get('password') }
      : { username: values.get('username'), role: values.get('role'), password: values.get('password') })
  }
  return (
    <form className="billing-form" onSubmit={submit} aria-labelledby="account-editor-title">
      <h3 id="account-editor-title">{editor.user ? `Đặt lại mật khẩu · ${editor.user.username}` : 'Tạo tài khoản'}</h3>
      {editor.user && <p>Các phiên đăng nhập của tài khoản này sẽ bị thu hồi. Trạng thái khóa được giữ nguyên.</p>}
      <fieldset disabled={busy || refreshing} className="billing-grid">
        {!editor.user && <>
          <Field label="Tên đăng nhập" name="username" error={error}>{props =>
            <input {...props} ref={firstField} required autoComplete="off" />}</Field>
          <Field label="Vai trò" name="role" error={error}>{props =>
            <select {...props} defaultValue="ACCOUNTANT"><option value="ACCOUNTANT">Kế toán</option><option value="BQL">Ban quản lý</option></select>}</Field>
        </>}
        <Field label="Mật khẩu tạm thời" name="password" error={error}>{props =>
          <input {...props} ref={editor.user ? firstField : undefined} type="password" required minLength={12}
            autoComplete="new-password"
            aria-describedby={[props['aria-describedby'], 'account-password-help'].filter(Boolean).join(' ')} />}</Field>
      </fieldset>
      <p id="account-password-help">Ít nhất 12 ký tự, tối đa 72 byte UTF-8. Chuyển mật khẩu cho người nhận qua kênh riêng.</p>
      {error && <BillingNotice error={error} />}
      <div className="billing-actions">
        <button className="button button--primary" disabled={busy || refreshing}>{busy ? 'Đang lưu…' : editor.user ? 'Đặt lại mật khẩu' : 'Lưu tài khoản'}</button>
        <button className="button button--secondary" type="button" disabled={busy} onClick={onCancel}>Hủy</button>
      </div>
    </form>
  )
}

export function AccountsPage({ role, currentUserId, api = accountApi }) {
  const [resource, setResource] = useState({ data: null, loading: true, error: null })
  const [revision, setRevision] = useState(0)
  const [editor, setEditor] = useState(null)
  const [confirmation, setConfirmation] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState('')
  const [awaitingRefresh, setAwaitingRefresh] = useState(false)
  const createBlocked = resource.loading || awaitingRefresh
  const inFlight = useRef(false)
  const mounted = useRef(false)
  const trigger = useRef(null)
  const title = useRef(null)
  const dialog = useRef(null)
  const cancelButton = useRef(null)
  const canManage = role === 'BQL'

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    if (!canManage) return
    const controller = new AbortController()
    api.list(controller.signal).then(data => {
      if (controller.signal.aborted) return
      setResource({ data, loading: false, error: null })
      setAwaitingRefresh(false)
    }).catch(failure => {
      if (!controller.signal.aborted) setResource({ data: null, loading: false, error: failure })
    })
    return () => controller.abort()
  }, [api, canManage, revision])

  function reload() {
    setResource({ data: null, loading: true, error: null })
    setRevision(value => value + 1)
  }

  useEffect(() => {
    if (!confirmation) return
    if (!dialog.current.open) dialog.current.showModal()
    cancelButton.current.focus()
  }, [confirmation])

  function cancelConfirmation() {
    if (inFlight.current) return
    setConfirmation(null)
    setError(null)
  }

  useEffect(() => {
    if (!editor && !confirmation && !resource.loading && trigger.current) {
      const target = document.getElementById(trigger.current) ?? title.current
      target?.focus()
      trigger.current = null
    }
  }, [editor, confirmation, resource.loading])

  function begin(event, next) {
    trigger.current = event.currentTarget.id
    setNotice('')
    setError(null)
    setEditor(next)
  }

  async function mutate(operation, message, resetsOwnPassword = false) {
    const creatingAccount = !!editor && !editor.user
    if (inFlight.current || awaitingRefresh || (creatingAccount && resource.loading)) return
    const sessionAtSubmit = authSession.getSnapshot()
    inFlight.current = true
    setBusy(true)
    setError(null)
    if (creatingAccount) setNotice('')
    try {
      await operation()
      if (resetsOwnPassword) {
        // Preserve success after navigation, without reloading with the revoked session.
        authSession.passwordChanged(sessionAtSubmit, `${message} Vui lòng đăng nhập lại bằng mật khẩu mới.`)
        return
      }
      if (!mounted.current) return
      setEditor(null)
      setConfirmation(null)
      setNotice(message)
      reload()
    } catch (failure) {
      if (!mounted.current) return
      const rejected = failure?.status >= 400 && failure?.status < 500
      if (rejected || (!creatingAccount && !confirmation)) {
        setError(failure)
        return
      }
      setAwaitingRefresh(true)
      if (confirmation) {
        const action = confirmation.active ? 'khóa' : 'mở khóa'
        setConfirmation(null)
        setNotice(`Chưa rõ tài khoản đã được ${action} hay chưa. Hãy kiểm tra trạng thái trong danh sách trước khi thao tác tiếp.`)
      } else {
        setError(failure)
        setNotice('Chưa rõ tài khoản đã được tạo hay chưa. Hãy kiểm tra danh sách bên dưới trước khi gửi lại.')
      }
      reload()
    } finally {
      inFlight.current = false
      if (mounted.current) setBusy(false)
    }
  }

  if (!canManage) return <div className="page-container"><h1>Tài khoản</h1><p role="alert">Bạn không có quyền quản lý tài khoản.</p></div>

  return (
    <div className="page-container billing-page accounts-page">
      <header className="page-heading"><div><h1 ref={title} tabIndex={-1}>Tài khoản</h1>
        <p className="page-description">Quản lý quyền truy cập của Ban quản lý và Kế toán.</p></div></header>
      <section className="content-card">
        <div className="card-header"><h2>Danh sách tài khoản</h2><div className="billing-actions">
          <button className="button button--secondary" type="button" disabled={busy || resource.loading}
            onClick={reload}>Tải lại</button>
          <button id="create-account" className="button button--primary" type="button" disabled={busy || createBlocked || !!editor || !!confirmation}
            onClick={event => begin(event, {})}>Tạo tài khoản</button>
        </div></div>
        {notice && <BillingNotice>{notice}</BillingNotice>}
        {editor && <AccountForm key={editor.user?.id ?? 'new'} editor={editor} busy={busy}
          refreshing={!editor.user && createBlocked} error={error}
          onCancel={() => { setEditor(null); setError(null); setAwaitingRefresh(false) }} onSave={input => {
            mutate(() => editor.user ? api.resetPassword(editor.user.id, input.password) : api.create(input),
              editor.user ? 'Đã đặt lại mật khẩu và thu hồi các phiên cũ.' : 'Đã tạo tài khoản.',
              !!editor.user && editor.user.id === currentUserId)
          }} />}
        {confirmation && <dialog ref={dialog} className="billing-dialog" aria-labelledby="account-confirm-title"
          aria-describedby="account-confirm-description" onCancel={event => {
            event.preventDefault()
            cancelConfirmation()
          }}>
          <h2 id="account-confirm-title">{confirmation.active ? 'Khóa' : 'Mở khóa'} tài khoản {confirmation.username}?</h2>
          <p id="account-confirm-description">{confirmation.active ? 'Người dùng sẽ không thể đăng nhập và các phiên đang mở sẽ bị thu hồi.'
            : 'Người dùng có thể đăng nhập lại. Các token cũ vẫn không dùng lại được.'}</p>
          {error && <BillingNotice error={error} />}
          <div className="billing-actions">
            <button type="button" className="button button--primary" disabled={busy} onClick={() =>
              mutate(() => api.changeActive(confirmation.id, !confirmation.active), confirmation.active ? 'Đã khóa tài khoản và thu hồi phiên.' : 'Đã mở khóa tài khoản.')}>
              {busy ? 'Đang lưu…' : 'Xác nhận'}</button>
            <button type="button" ref={cancelButton} className="button button--secondary" disabled={busy} onClick={cancelConfirmation}>Hủy</button>
          </div>
        </dialog>}
        <DataState resource={{ ...resource, reload }} loading="Đang tải tài khoản…" empty="Chưa có tài khoản.">{rows => (
          <div className="table-scroll"><table className="data-table billing-table">
            <thead><tr><th scope="col">Tên đăng nhập</th><th scope="col">Vai trò</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th></tr></thead>
            <tbody>{rows.map(user => <tr key={user.id}>
              <th scope="row">{user.username}{user.id === currentUserId && <small className="account-self">Đang sử dụng</small>}</th>
              <td data-label="Vai trò">{roleLabels[user.role]}</td><td data-label="Trạng thái">{user.active ? 'Đang hoạt động' : 'Đã khóa'}</td>
              <td data-label="Thao tác"><div className="billing-actions account-actions">
                <button id={`toggle-account-${user.id}`} className="button button--secondary" type="button"
                  disabled={busy || !!editor || !!confirmation || (user.id === currentUserId && user.active)}
                  title={user.id === currentUserId ? 'Không được tự khóa tài khoản đang sử dụng' : undefined}
                  onClick={event => { trigger.current = event.currentTarget.id; setNotice(''); setError(null); setConfirmation(user) }}>
                  {user.active ? 'Khóa' : 'Mở khóa'}</button>
                <button id={`reset-account-${user.id}`} className="button button--secondary" type="button" disabled={busy || !!editor || !!confirmation}
                  onClick={event => begin(event, { user })}>Đặt lại mật khẩu</button>
              </div></td>
            </tr>)}</tbody>
          </table></div>
        )}</DataState>
      </section>
    </div>
  )
}
