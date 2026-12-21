import { useEffect, useMemo, useState } from 'react'
import { billingActionsApi, utilityReadingDraft } from '../api/billingActionsApi.js'
import { BillingNotice } from './BillingFields.jsx'

function refreshReadings(current, rows, request) {
  const previousRows = new Map(current.rows.map((row) => [row.apartmentId, row]))
  const values = Object.fromEntries(rows.map((row) => {
    const previous = previousRows.get(row.apartmentId)
    const hasDraft = previous && utilityReadingDraft([previous], current.values).hasPendingChanges
    return [row.apartmentId, hasDraft ? current.values[row.apartmentId] : row.quantity ?? '']
  }))
  const serverChanged = rows.length !== current.rows.length
    || rows.some((row) => previousRows.get(row.apartmentId)?.quantity !== row.quantity)
  const updatedElsewhere = (current.updatedElsewhere || serverChanged) && utilityReadingDraft(rows, values).hasPendingChanges
  return { request, rows, values, error: null, updatedElsewhere, saved: false }
}

// HT3.16: nhập chỉ số (điện, nước...) cho loại phí per_unit trước khi xem trước và phát hành.
export function UtilityReadingsPanel({
  periodId, feeTypeId, editable, refreshRevision, onSaved, onPendingChange, api = billingActionsApi,
}) {
  const [state, setState] = useState({
    request: null, rows: [], values: {}, error: null, updatedElsewhere: false, saved: false,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [revision, setRevision] = useState(0)
  const request = useMemo(() => ({ periodId, feeTypeId, refreshRevision, revision, api }),
    [periodId, feeTypeId, refreshRevision, revision, api])
  const loading = state.request !== request
  const loadError = loading ? null : state.error

  useEffect(() => {
    if (!loading || busy) return
    const controller = new AbortController()
    request.api.readings(request.periodId, request.feeTypeId, controller.signal).then((rows) => {
      if (controller.signal.aborted) return
      setState((current) => refreshReadings(current, rows, request))
    }, (failure) => {
      if (!controller.signal.aborted) setState((current) => ({ ...current, request, error: failure }))
    })
    return () => controller.abort()
  }, [request, loading, busy])

  const { changes, hasClearedReading, hasPendingChanges } = utilityReadingDraft(state.rows, state.values)
  useEffect(() => {
    onPendingChange?.(hasPendingChanges)
    return () => onPendingChange?.(false)
  }, [hasPendingChanges, onPendingChange])

  function changeReading(apartmentId, value) {
    setState((current) => {
      const values = { ...current.values, [apartmentId]: value }
      const updatedElsewhere = current.updatedElsewhere && utilityReadingDraft(current.rows, values).hasPendingChanges
      return { ...current, values, updatedElsewhere, saved: false }
    })
  }

  function retryReadings() {
    setRevision((value) => value + 1)
  }

  async function save(event) {
    event.preventDefault()
    if (!editable || busy || loading || loadError || !changes.length || hasClearedReading) return
    setBusy(true)
    setError(null)
    try {
      const rows = await api.saveReadings(periodId, feeTypeId, changes)
      const values = Object.fromEntries(rows.map((row) => [row.apartmentId, row.quantity ?? '']))
      setState({ request, rows, values, error: null, updatedElsewhere: false, saved: true })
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
        {!loading && !loadError && <p>{summary}</p>}</div></div>
      {hasPendingChanges ? <BillingNotice>{hasClearedReading
        ? 'Có chỉ số đã lưu bị để trống. Nhập giá trị hợp lệ hoặc điền lại chỉ số cũ trước khi tiếp tục.'
        : 'Có chỉ số chưa lưu. Bản xem trước dùng chỉ số đã lưu. Hãy lưu trước khi phát hành.'}</BillingNotice>
        : !loading && !loadError && state.saved && <BillingNotice>Đã lưu chỉ số. Hãy xem trước lại trước khi phát hành.</BillingNotice>}
      {!loading && !loadError && state.updatedElsewhere && (
        <BillingNotice>Có dữ liệu mới trên máy chủ. Các chỉ số đang nhập dở được giữ lại.</BillingNotice>
      )}
      {loadError ? <BillingNotice error={loadError} onRetry={retryReadings} />
        : loading ? <BillingNotice>Đang tải…</BillingNotice>
        : <form className="readings-form" onSubmit={save}><div className="table-scroll"><table className="data-table billing-table">
          <thead><tr><th scope="col">Căn hộ</th><th scope="col">Chỉ số tiêu thụ</th></tr></thead>
          <tbody>{state.rows.map((row) => <tr key={row.apartmentId}><th scope="row">{row.apartmentCode}</th>
            <td>{editable ? <input aria-label={`Chỉ số ${row.apartmentCode}`} inputMode="decimal"
              value={state.values[row.apartmentId] ?? ''} disabled={busy}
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
