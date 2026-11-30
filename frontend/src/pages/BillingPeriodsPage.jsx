import { useId, useState } from 'react'
import { billingRequest, billingRoutes, useBillingData, useBillingSave } from '../api/billingApi.js'
import { BillingNotice, DataState, Field } from '../components/BillingFields.jsx'
import { dateLabel, errorMessage } from '../components/billingPresentation.js'

function monthBounds(value) {
  if (!/^\d{4}-\d{2}$/.test(value)) return ['', '']
  const [year, month] = value.split('-').map(Number)
  const nextYear = month === 12 ? year + 1 : year
  const nextMonth = month === 12 ? 1 : month + 1
  return [value + '-01', `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`]
}

function PeriodForm({ onSaved, onCancel }) {
  const fees = useBillingData(billingRoutes.fees)
  const apartments = useBillingData(billingRoutes.apartments)
  const { save, saving, error } = useBillingSave()
  const [month, setMonth] = useState('')
  const [selected, setSelected] = useState([])
  const scopeErrorId = useId()
  const [start, end] = monthBounds(month)
  const activeFees = fees.data?.filter((fee) => fee.active) ?? []
  const canSubmit = selected.length && apartments.data?.length && !apartments.error && !fees.error

  function submit(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const payload = {
      periodCode: values.get('periodCode'),
      startsOn: values.get('startsOn'),
      endsBefore: values.get('endsBefore'),
      fees: selected.map((id) => ({ feeTypeId: id, apartmentIds: values.getAll(`apartments-${id}`).map(Number) })),
    }
    save(() => billingRequest(billingRoutes.periods, 'POST', payload), onSaved)
  }

  return (
    <form className="billing-form" onSubmit={submit}>
      <h3>Tạo kỳ thu</h3>
      <fieldset disabled={saving} className="billing-grid">
        <Field label="Tháng thu" name="periodCode" error={error}>{(props) =>
          <input {...props} type="month" min="1000-01" max="9999-11" value={month} required
            onChange={(event) => setMonth(event.target.value)} />}</Field>
        <Field label="Ngày bắt đầu kỳ" name="startsOn" error={error}>{(props) =>
          <input {...props} type="date" value={start} readOnly />}</Field>
        <Field label="Mốc kết thúc kỳ (không bao gồm)" name="endsBefore" error={error}>{(props) =>
          <input {...props} type="date" value={end} readOnly />}</Field>
      </fieldset>
      <fieldset className="billing-scope" disabled={saving} aria-describedby={error?.field === 'fees' ? scopeErrorId : undefined}>
        <legend>Loại phí và căn hộ áp dụng</legend>
        {error?.field === 'fees' && <p className="field-error" id={scopeErrorId} role="alert">{errorMessage(error)}</p>}
        {fees.error ? <BillingNotice error={fees.error} onRetry={fees.reload} /> : fees.loading
          ? <BillingNotice>Đang tải danh mục phí…</BillingNotice> : !activeFees.length
            ? <BillingNotice>Chưa có loại phí đang áp dụng.</BillingNotice> : activeFees.map((fee) => (
              <div key={fee.id} className="billing-scope-item">
                <label className="billing-checkbox">
                  <input type="checkbox" checked={selected.includes(fee.id)} onChange={(event) =>
                    setSelected((current) => event.target.checked
                      ? [...current, fee.id] : current.filter((id) => id !== fee.id))} />
                  {fee.code} · {fee.name}
                </label>
                {selected.includes(fee.id) && <fieldset className="billing-targets">
                  <legend>Căn hộ áp dụng · {fee.code}</legend>
                  <DataState resource={apartments} loading="Đang tải căn hộ…" empty="Chưa có căn hộ.">{(rows) =>
                    <div className="billing-checklist">{rows.map((apartment) =>
                      <label key={apartment.id} className="billing-checkbox">
                        <input type="checkbox" name={`apartments-${fee.id}`} value={apartment.id} />{apartment.code}
                      </label>)}</div>}
                  </DataState>
                </fieldset>}
              </div>
            ))}
      </fieldset>
      {error && !['periodCode', 'startsOn', 'endsBefore', 'fees'].includes(error.field) && <BillingNotice error={error} />}
      <div className="billing-actions">
        <button className="button button--primary" disabled={saving || !canSubmit}>{saving ? 'Đang lưu…' : 'Lưu kỳ thu'}</button>
        <button className="button button--secondary" disabled={saving} type="button" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  )
}

export function BillingPeriodsPage({ role }) {
  const periods = useBillingData(billingRoutes.periods)
  const [editing, setEditing] = useState(false)
  const [notice, setNotice] = useState('')
  return (
    <div className="page-container billing-page">
      <header className="page-heading"><div><h1>Kỳ thu</h1><p className="page-description">Xem thời gian và phạm vi tính phí theo tháng.</p></div></header>
      <section className="content-card">
        <div className="card-header"><h2>Danh sách kỳ thu</h2>
          {role === 'BQL' && !editing && !periods.loading && <button className="button button--primary" type="button"
            onClick={() => { setNotice(''); setEditing(true) }}>Tạo kỳ thu</button>}
        </div>
        {notice && <BillingNotice>{notice}</BillingNotice>}
        {editing && <PeriodForm onCancel={() => setEditing(false)} onSaved={(period) => {
          setEditing(false); periods.reload(); setNotice(`Đã tạo kỳ thu ${period.periodCode}.`)
        }} />}
        <DataState resource={periods} loading="Đang tải kỳ thu…" empty="Chưa có kỳ thu.">{(rows) => (
          <div className="table-scroll"><table className="data-table billing-table">
            <thead><tr><th scope="col">Kỳ thu</th><th scope="col">Bắt đầu</th><th scope="col">Đến trước</th>
              <th scope="col">Trạng thái</th><th scope="col">Phạm vi áp dụng</th></tr></thead>
            <tbody>{rows.map((period) => <tr key={period.id}>
              <th scope="row">{period.periodCode}</th><td>{dateLabel(period.startsOn)}</td><td>{dateLabel(period.endsBefore)}</td>
              <td><span className={`billing-status billing-status--${period.status === 'OPEN' ? 'active' : 'closed'}`}>
                {period.status === 'OPEN' ? 'Đang mở' : 'Đã đóng'}
              </span></td>
              <td>{period.fees.length ? <ul className="billing-list">{period.fees.map((fee) => <li key={fee.id}>
                {fee.code} · {fee.targets.map((target) => target.code).join(', ') || 'Chưa có căn hộ'}
              </li>)}</ul> : 'Chưa có phí'}</td>
            </tr>)}</tbody>
          </table></div>
        )}</DataState>
      </section>
    </div>
  )
}
