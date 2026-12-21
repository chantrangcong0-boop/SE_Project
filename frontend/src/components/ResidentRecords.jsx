import { useEffect, useRef, useState } from 'react'
import { eventLabels, registrationKinds, residentRecordsApi } from '../api/residentRecordsApi.js'
import { BillingNotice, Field } from './BillingFields.jsx'
import { dateLabel } from './billingPresentation.js'
import { Icon } from './Icon.jsx'
import {
  buildResidentLabels,
  canCancelRegistration,
  canEndRegistrationToday,
  endRegistrationToday,
  registrationPeriodLabel,
  registrationStatusLabel,
  todayInVietnam,
} from './registrationStatus.js'

function useRecords(apartmentId, revision, api) {
  const [state, setState] = useState({ loading: true, registrations: [], history: [], error: null })
  const [reloadKey, setReloadKey] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    Promise.all([api.registrations(apartmentId, controller.signal), api.history(apartmentId, controller.signal)])
      .then(([registrations, history]) => {
        if (!controller.signal.aborted) setState({ loading: false, registrations, history, error: null })
      }, (error) => {
        if (!controller.signal.aborted) setState({ loading: false, registrations: [], history: [], error })
      })
    return () => controller.abort()
  }, [apartmentId, revision, reloadKey, api])
  return { ...state, reload: () => setReloadKey((value) => value + 1) }
}

function RegistrationForm({ residents, residentLabels, busy, saving, error, onSave, onCancel }) {
  const first = useRef(null)
  useEffect(() => { first.current?.focus() }, [])
  function submit(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    onSave(values)
  }
  return (
    <form className="billing-form" onSubmit={submit} aria-labelledby="registration-form-title">
      <h3 id="registration-form-title">Khai báo tạm trú / tạm vắng</h3>
      <fieldset className="billing-grid" disabled={busy}>
        <Field label="Cư dân" name="residentId" error={error}>{(props) =>
          <select {...props} ref={first} required>
            {residents.map((resident) => (
              <option key={resident.id} value={resident.id}>
                {residentLabels.get(resident.id) ?? resident.fullName}
              </option>
            ))}
          </select>}</Field>
        <Field label="Loại" name="kind" error={error}>{(props) =>
          <select {...props} defaultValue="TEMP_ABSENCE">
            {Object.entries(registrationKinds).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>}</Field>
        <Field label="Từ ngày" name="startsOn" error={error}>{(props) =>
          <input {...props} type="date" required defaultValue={todayInVietnam()} />}</Field>
        <Field label="Đến ngày (bỏ trống nếu chưa rõ)" name="endsOn" error={error}>{(props) =>
          <input {...props} type="date" />}</Field>
        <Field label="Nơi đến / nơi thường trú" name="address" error={error}>{(props) =>
          <input {...props} maxLength={255} />}</Field>
        <Field label="Lý do" name="reason" error={error}>{(props) =>
          <input {...props} required maxLength={500} />}</Field>
      </fieldset>
      {error && <BillingNotice error={error} />}
      <div className="billing-actions">
        <button className="button button--primary" disabled={busy}>{saving ? 'Đang lưu…' : 'Lưu khai báo'}</button>
        <button className="button button--secondary" type="button" disabled={busy} onClick={onCancel}>Hủy</button>
      </div>
    </form>
  )
}

export function ResidentRecords({ apartmentId, residents, canManage, revision = 0, api = residentRecordsApi }) {
  const records = useRecords(apartmentId, revision, api)
  const [editing, setEditing] = useState(false)
  const [pending, setPending] = useState(null)
  const busy = pending !== null
  const [formError, setFormError] = useState(null)
  const [endError, setEndError] = useState(null)
  const [notice, setNotice] = useState('')
  const active = residents.filter((resident) => resident.status === 'ACTIVE')
  const residentLabels = buildResidentLabels(residents)
  const current = todayInVietnam()

  async function run(action, operation) {
    if (busy) return
    const registering = action === 'register'
    const setError = registering ? setFormError : setEndError
    setPending(action)
    setError(null)
    setNotice('')
    try {
      await operation()
      if (registering) setEditing(false)
      setNotice({ register: 'Đã lưu khai báo.', end: 'Đã kết thúc khai báo.', cancel: 'Đã hủy khai báo.' }[action])
      records.reload()
    } catch (failure) {
      setError(failure)
    } finally {
      setPending(null)
    }
  }

  return (
    <>
      <section className="content-card residents-card" aria-labelledby="registrations-title">
        <div className="card-header section-heading">
          <span className="section-icon"><Icon name="calendar" size={19} /></span>
          <h2 id="registrations-title">Tạm trú, tạm vắng</h2>
          {canManage && active.length > 0 && !editing && <button className="button button--secondary" type="button"
            onClick={() => { setNotice(''); setFormError(null); setEditing(true) }}>Khai báo mới</button>}
        </div>
        {notice && <BillingNotice>{notice}</BillingNotice>}
        {editing && <RegistrationForm residents={active} residentLabels={residentLabels}
          busy={busy} saving={pending === 'register'} error={formError}
          onCancel={() => { setEditing(false); setFormError(null) }}
          onSave={({ residentId, ...values }) => run('register', () => api.register(residentId, values))} />}
        {endError && <BillingNotice error={endError} />}
        {records.error ? <BillingNotice error={records.error} onRetry={records.reload} />
          : records.loading ? <BillingNotice>Đang tải…</BillingNotice>
          : records.registrations.length === 0 ? <p className="card-empty">Chưa có khai báo tạm trú hoặc tạm vắng.</p>
          : <div className="table-scroll"><table className="data-table billing-table">
            <thead><tr><th scope="col">Cư dân</th><th scope="col">Loại</th><th scope="col">Thời gian</th>
              <th scope="col">Nơi đến / lý do</th><th scope="col">Trạng thái</th></tr></thead>
            <tbody>{records.registrations.map((row) => (
              <tr key={row.id}>
                <th scope="row">{residentLabels.get(row.residentId) ?? row.residentName}</th>
                <td data-label="Loại">{registrationKinds[row.kind]}</td>
                <td data-label="Thời gian">{registrationPeriodLabel(row, dateLabel)}</td>
                <td data-label="Nơi đến / lý do">{[row.address, row.reason].filter(Boolean).join(' · ')}</td>
                <td data-label="Trạng thái">{registrationStatusLabel(row, current)}
                  {canManage && canEndRegistrationToday(row, current) && <button className="button button--secondary" type="button"
                    disabled={busy} onClick={() => run('end', () => endRegistrationToday(api, row.id))}>
                    Kết thúc hôm nay</button>}
                  {canManage && canCancelRegistration(row, current) && <button className="button button--secondary" type="button"
                    disabled={busy} onClick={() => run('cancel', () => api.cancel(row.id))}>
                    Hủy khai báo</button>}</td>
              </tr>
            ))}</tbody>
          </table></div>}
      </section>

      <section className="content-card residents-card" aria-labelledby="history-title">
        <div className="card-header section-heading">
          <span className="section-icon"><Icon name="refresh" size={19} /></span>
          <h2 id="history-title">Lịch sử biến động nhân khẩu</h2>
        </div>
        {records.error ? null : records.loading ? <BillingNotice>Đang tải…</BillingNotice>
          : records.history.length === 0 ? <p className="card-empty">Chưa có biến động.</p>
          : <ol className="resident-history">{records.history.map((row) => (
            <li key={row.id}>
              <time dateTime={row.occurredOn}>{dateLabel(row.occurredOn)}</time>
              <span><strong>{residentLabels.get(row.residentId) ?? row.residentName}</strong> · {eventLabels[row.eventType]}
                {row.detail && <span className="resident-history-detail"> · {row.detail}</span>}</span>
            </li>
          ))}</ol>}
      </section>
    </>
  )
}
