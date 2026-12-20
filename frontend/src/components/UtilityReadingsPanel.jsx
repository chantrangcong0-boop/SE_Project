import { useEffect, useState } from 'react'
import { billingActionsApi, utilityReadingDraft } from '../api/billingActionsApi.js'
import { BillingNotice } from './BillingFields.jsx'

// HT3.16: nhập chỉ số (điện, nước...) cho loại phí per_unit trước khi xem trước và phát hành.
export function UtilityReadingsPanel({ periodId, feeTypeId, editable, onSaved, onPendingChange, api = billingActionsApi }) {
  const [state, setState] = useState({ loading: true, rows: [], error: null })
  const [values, setValues] = useState({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState('')
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    api.readings(periodId, feeTypeId, controller.signal).then((rows) => {
      if (controller.signal.aborted) return
      setState({ loading: false, rows, error: null })
      setValues(Object.fromEntries(rows.map((row) => [row.apartmentId, row.quantity ?? ''])))
    }, (failure) => {
      if (!controller.signal.aborted) setState({ loading: false, rows: [], error: failure })
    })
    return () => controller.abort()
  }, [periodId, feeTypeId, revision, api])

  const { changes, hasClearedReading, hasPendingChanges } = utilityReadingDraft(state.rows, values)
  useEffect(() => {
    onPendingChange?.(hasPendingChanges)
    return () => onPendingChange?.(false)
  }, [hasPendingChanges, onPendingChange])

  function changeReading(apartmentId, value) {
    setValues((current) => ({ ...current, [apartmentId]: value }))
    setNotice('')
  }

  function retryReadings() {
    setState({ loading: true, rows: [], error: null })
    setRevision((value) => value + 1)
  }

  async function save(event) {
    event.preventDefault()
    if (!editable || busy || !changes.length || hasClearedReading) return
    setBusy(true)
    setError(null)
    setNotice('')
    try {
      const rows = await api.saveReadings(periodId, feeTypeId, changes)
      setState({ loading: false, rows, error: null })
      setValues(Object.fromEntries(rows.map((row) => [row.apartmentId, row.quantity ?? ''])))
      setNotice('Đã lưu chỉ số. Hãy xem trước lại trước khi phát hành.')
      onSaved?.()
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  const missing = state.rows.filter((row) => row.quantity === null).length
  const summary = state.rows.length === 0 ? 'Chưa có căn hộ trong phạm vi.'
    : missing ? `Còn ${missing} căn chưa có chỉ số.` : 'Đã đủ chỉ số cho các căn trong phạm vi.'
  return (
    <section className="content-card" aria-labelledby="readings-title">
      <div className="card-header"><div><h2 id="readings-title">Chỉ số tiêu thụ trong kỳ</h2>
        {!state.loading && !state.error && <p>{summary}</p>}</div></div>
      {hasPendingChanges ? <BillingNotice>{hasClearedReading
        ? 'Có chỉ số đã lưu bị để trống. Nhập giá trị hợp lệ hoặc điền lại chỉ số cũ trước khi tiếp tục.'
        : 'Có chỉ số chưa lưu. Bản xem trước dùng chỉ số đã lưu. Hãy lưu trước khi phát hành.'}</BillingNotice>
        : notice && <BillingNotice>{notice}</BillingNotice>}
      {state.error ? <BillingNotice error={state.error} onRetry={retryReadings} />
        : state.loading ? <BillingNotice>Đang tải…</BillingNotice>
        : <form className="readings-form" onSubmit={save}><div className="table-scroll"><table className="data-table billing-table">
          <thead><tr><th scope="col">Căn hộ</th><th scope="col">Chỉ số tiêu thụ</th></tr></thead>
          <tbody>{state.rows.map((row) => <tr key={row.apartmentId}><th scope="row">{row.apartmentCode}</th>
            <td>{editable ? <input aria-label={`Chỉ số ${row.apartmentCode}`} inputMode="decimal"
              value={values[row.apartmentId] ?? ''} disabled={busy}
              onChange={(event) => changeReading(row.apartmentId, event.target.value)} />
              : row.quantity ?? '—'}</td></tr>)}</tbody>
        </table></div>
        {error && <BillingNotice error={error} />}
        {editable && <div className="billing-actions">
          <button className="button button--primary" disabled={busy || !changes.length || hasClearedReading}>
            {busy ? 'Đang lưu…' : 'Lưu chỉ số'}</button>
        </div>}</form>}
    </section>
  )
}
