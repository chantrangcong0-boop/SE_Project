import { useEffect, useRef, useState } from 'react'
import { vehicleApi, vehicleToday, vehicleTypes } from '../api/vehicleApi.js'
import { BillingNotice, Field } from './BillingFields.jsx'
import { dateLabel } from './billingPresentation.js'
import { Icon } from './Icon.jsx'
import './VehicleList.css'

// HT3.14: phương tiện của căn hộ; số xe đang gửi là căn cứ tính phí gửi xe.
export function VehicleList({ apartmentId, canManage, api = vehicleApi }) {
  const [state, setState] = useState({ loading: true, rows: [], error: null })
  const [revision, setRevision] = useState(0)
  const [editing, setEditing] = useState(false)
  const [removingId, setRemovingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState('')
  const inFlight = useRef(false)
  const mounted = useRef(false)
  const firstField = useRef(null)
  const registerButton = useRef(null)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  useEffect(() => { if (editing) firstField.current?.focus() }, [editing])

  useEffect(() => {
    const controller = new AbortController()
    api.list(apartmentId, controller.signal).then((rows) => {
      if (!controller.signal.aborted) setState({ loading: false, rows, error: null })
    }, (failure) => {
      if (!controller.signal.aborted) setState({ loading: false, rows: [], error: failure })
    })
    return () => controller.abort()
  }, [apartmentId, revision, api])

  async function run(operation, message) {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError(null)
    try {
      await operation()
      if (!mounted.current) return
      setEditing(false)
      setRemovingId(null)
      registerButton.current?.focus()
      setNotice(message)
      setRevision((value) => value + 1)
    } catch (failure) {
      if (mounted.current) setError(failure)
    } finally {
      inFlight.current = false
      if (mounted.current) setBusy(false)
    }
  }

  const active = state.rows.filter((row) => row.status === 'ACTIVE')
  const current = vehicleToday()
  return (
    <section className="content-card residents-card vehicle-card" aria-labelledby="vehicles-title">
      <div className="card-header section-heading">
        <span className="section-icon"><Icon name="layers" size={19} /></span>
        <h2 id="vehicles-title">Phương tiện ({active.length} đang gửi)</h2>
        {canManage && !editing && removingId === null && <button ref={registerButton} className="button button--secondary" type="button" disabled={busy}
          onClick={() => { setNotice(''); setError(null); setEditing(true) }}>Đăng ký xe</button>}
      </div>
      {notice && <BillingNotice>{notice}</BillingNotice>}
      {editing && <form className="billing-form" aria-label="Đăng ký phương tiện" onSubmit={(event) => {
        event.preventDefault()
        const values = Object.fromEntries(new FormData(event.currentTarget))
        run(() => api.register(apartmentId, values), 'Đã đăng ký phương tiện.')
      }}>
        <fieldset className="billing-grid" disabled={busy}>
          <Field label="Loại xe" name="vehicleType" error={error}>{(props) =>
            <select {...props} ref={firstField} defaultValue="MOTORBIKE">
              {Object.entries(vehicleTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>}</Field>
          <Field label="Biển số (xe đạp có thể bỏ trống)" name="plateNumber" error={error}>{(props) =>
            <input {...props} maxLength={16} placeholder="29X1-12345" />}</Field>
          <Field label="Mô tả" name="description" error={error}>{(props) =>
            <input {...props} maxLength={120} placeholder="Màu, hãng xe" />}</Field>
          <Field label="Ngày đăng ký" name="registeredOn" error={error}>{(props) =>
            <input {...props} type="date" defaultValue={current} max={current} />}</Field>
        </fieldset>
        {error && <BillingNotice error={error} />}
        <div className="billing-actions">
          <button className="button button--primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu'}</button>
          <button className="button button--secondary" type="button" disabled={busy}
            onClick={() => { setEditing(false); setError(null); registerButton.current?.focus() }}>Hủy</button>
        </div>
      </form>}
      {!editing && removingId === null && error && <BillingNotice error={error} />}
      {state.error ? <BillingNotice error={state.error} onRetry={() => setRevision((value) => value + 1)} />
        : state.loading ? <BillingNotice>Đang tải…</BillingNotice>
        : state.rows.length === 0 ? <p className="card-empty">Căn hộ chưa đăng ký phương tiện.</p>
        : <div className="table-scroll"><table className="data-table billing-table">
          <thead><tr><th scope="col">Biển số</th><th scope="col">Loại</th><th scope="col">Mô tả</th>
            <th scope="col">Thời gian</th><th scope="col">Trạng thái</th></tr></thead>
          <tbody>{state.rows.map((row) => <tr key={row.id}>
            <th scope="row">{row.plateNumber ?? '—'}</th>
            <td data-label="Loại">{vehicleTypes[row.vehicleType]}</td>
            <td data-label="Mô tả">{row.description ?? '—'}</td>
            <td data-label="Thời gian">{dateLabel(row.registeredOn)}{row.removedOn && ' → ' + dateLabel(row.removedOn)}</td>
            <td data-label="Trạng thái"><div className="vehicle-status"><span>{row.status === 'ACTIVE' ? 'Đang gửi' : 'Đã thôi gửi'}</span>
              {canManage && row.status === 'ACTIVE' && removingId !== row.id && <button className="button button--secondary" type="button"
                disabled={busy} onClick={() => { setNotice(''); setError(null); setRemovingId(row.id) }}>
                Thôi gửi xe</button>}
              {removingId === row.id && <form className="billing-form" aria-label={`Thôi gửi xe ${row.plateNumber ?? row.id}`}
                onSubmit={(event) => {
                  event.preventDefault()
                  const { removedOn } = Object.fromEntries(new FormData(event.currentTarget))
                  run(() => api.remove(row.id, removedOn), 'Đã cập nhật thôi gửi xe.')
                }}>
                <Field label="Ngày thôi gửi" name="removedOn" error={error}>{(props) =>
                  <input {...props} type="date" required defaultValue={current} max={current} />}</Field>
                <div className="billing-actions">
                  <button className="button button--primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Xác nhận'}</button>
                  <button className="button button--secondary" type="button" disabled={busy}
                    onClick={() => { setRemovingId(null); setError(null) }}>Hủy</button>
                </div>
              </form>}</div></td>
          </tr>)}</tbody>
        </table></div>}
    </section>
  )
}
