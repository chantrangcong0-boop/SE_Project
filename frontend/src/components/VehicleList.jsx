import { useEffect, useRef, useState } from 'react'
import { vehicleApi, vehicleToday, vehicleTypes } from '../api/vehicleApi.js'
import { BillingNotice, Field } from './BillingFields.jsx'
import { dateLabel } from './billingPresentation.js'
import { Icon } from './Icon.jsx'
import { freshVehicleDate, vehicleDayRefreshDelay, vehicleHeading } from './vehicleListLogic.js'
import './VehicleList.css'

// HT3.14: phương tiện của căn hộ; số xe đang gửi là căn cứ tính phí gửi xe.
export function VehicleList({ apartmentId, canManage, api = vehicleApi }) {
  const [state, setState] = useState({ loading: true, rows: [], error: null })
  const [revision, setRevision] = useState(0)
  const [editing, setEditing] = useState(false)
  const [removingId, setRemovingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [registerError, setRegisterError] = useState(null)
  const [removeError, setRemoveError] = useState(null)
  const [currentDay, setCurrentDay] = useState(vehicleToday)
  const [notice, setNotice] = useState('')
  const inFlight = useRef(false)
  const mounted = useRef(false)
  const firstField = useRef(null)
  const registerButton = useRef(null)
  const registeredDate = useRef(null)
  const removedDate = useRef(null)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  useEffect(() => { if (editing) firstField.current?.focus() }, [editing])

  useEffect(() => {
    let timer
    function refreshDay() {
      const freshDay = vehicleToday()
      setCurrentDay((displayedDay) => {
        if (freshDay === displayedDay) return displayedDay
        for (const field of [registeredDate.current, removedDate.current]) {
          if (field?.value === displayedDay) field.value = freshDay
        }
        return freshDay
      })
    }
    function scheduleRefresh() {
      clearTimeout(timer)
      timer = setTimeout(() => {
        refreshDay()
        scheduleRefresh()
      }, vehicleDayRefreshDelay())
    }
    function refreshVisibleDay() {
      if (!document.hidden) refreshDay()
    }
    scheduleRefresh()
    document.addEventListener('visibilitychange', refreshVisibleDay)
    window.addEventListener('focus', refreshDay)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refreshVisibleDay)
      window.removeEventListener('focus', refreshDay)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    api.list(apartmentId, controller.signal).then((rows) => {
      if (!controller.signal.aborted) setState({ loading: false, rows, error: null })
    }, (failure) => {
      if (!controller.signal.aborted) setState({ loading: false, rows: [], error: failure })
    })
    return () => controller.abort()
  }, [apartmentId, revision, api])

  async function run(operation, message, setFormError, onSuccess) {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setFormError(null)
    try {
      await operation()
      if (!mounted.current) return
      onSuccess()
      setNotice(message)
      setRevision((value) => value + 1)
    } catch (failure) {
      if (mounted.current) setFormError(failure)
    } finally {
      inFlight.current = false
      if (mounted.current) setBusy(false)
    }
  }

  return (
    <section className="content-card residents-card vehicle-card" aria-labelledby="vehicles-title">
      <div className="card-header section-heading">
        <span className="section-icon"><Icon name="layers" size={19} /></span>
        <h2 id="vehicles-title">{vehicleHeading(state)}</h2>
        {canManage && !editing && removingId === null && <button ref={registerButton} className="button button--secondary" type="button" disabled={busy}
          onClick={() => { setNotice(''); setRegisterError(null); setEditing(true) }}>Đăng ký xe</button>}
      </div>
      {notice && <BillingNotice>{notice}</BillingNotice>}
      {editing && <form className="billing-form" aria-label="Đăng ký phương tiện" onSubmit={(event) => {
        event.preventDefault()
        const values = Object.fromEntries(new FormData(event.currentTarget))
        const freshDay = vehicleToday()
        values.registeredOn = freshVehicleDate(values.registeredOn, currentDay, freshDay)
        setCurrentDay(freshDay)
        run(() => api.register(apartmentId, values), 'Đã đăng ký phương tiện.', setRegisterError, () => {
          setEditing(false)
          registerButton.current?.focus()
        })
      }}>
        <fieldset className="billing-grid" disabled={busy}>
          <Field label="Loại xe" name="vehicleType" error={registerError}>{(props) =>
            <select {...props} ref={firstField} defaultValue="MOTORBIKE">
              {Object.entries(vehicleTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>}</Field>
          <Field label="Biển số (xe đạp có thể bỏ trống)" name="plateNumber" error={registerError}>{(props) =>
            <input {...props} placeholder="29X1-12345" />}</Field>
          <Field label="Mô tả" name="description" error={registerError}>{(props) =>
            <input {...props} maxLength={120} placeholder="Màu, hãng xe" />}</Field>
          <Field label="Ngày đăng ký" name="registeredOn" error={registerError}>{(props) =>
            <input {...props} ref={registeredDate} type="date" defaultValue={currentDay} max={currentDay} />}</Field>
        </fieldset>
        {registerError && <BillingNotice error={registerError} />}
        <div className="billing-actions">
          <button className="button button--primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu'}</button>
          <button className="button button--secondary" type="button" disabled={busy}
            onClick={() => { setEditing(false); setRegisterError(null); registerButton.current?.focus() }}>Hủy</button>
        </div>
      </form>}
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
                disabled={busy} onClick={() => { setNotice(''); setRemoveError(null); setRemovingId(row.id) }}>
                Thôi gửi xe</button>}
              {removingId === row.id && <form className="billing-form" aria-label={`Thôi gửi xe ${row.plateNumber ?? row.id}`}
                onSubmit={(event) => {
                  event.preventDefault()
                  const { removedOn } = Object.fromEntries(new FormData(event.currentTarget))
                  const freshDay = vehicleToday()
                  const submittedDay = freshVehicleDate(removedOn, currentDay, freshDay)
                  setCurrentDay(freshDay)
                  run(() => api.remove(row.id, submittedDay), 'Đã cập nhật thôi gửi xe.', setRemoveError,
                    () => setRemovingId(null))
                }}>
                <Field label="Ngày thôi gửi" name="removedOn" error={removeError}>{(props) =>
                  <input {...props} ref={removedDate} type="date" required defaultValue={currentDay} max={currentDay} />}</Field>
                {removeError && <BillingNotice error={removeError} />}
                <div className="billing-actions">
                  <button className="button button--primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Xác nhận'}</button>
                  <button className="button button--secondary" type="button" disabled={busy}
                    onClick={() => { setRemovingId(null); setRemoveError(null) }}>Hủy</button>
                </div>
              </form>}</div></td>
          </tr>)}</tbody>
        </table></div>}
    </section>
  )
}
