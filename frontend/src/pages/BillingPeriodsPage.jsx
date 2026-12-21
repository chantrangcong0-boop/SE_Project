import { useEffect, useId, useRef, useState } from 'react'
import { billingRequest, billingRoutes, closePeriod, loadBilling, useBillingData, useBillingSave } from '../api/billingApi.js'
import { BillingNotice, DataState, Field } from '../components/BillingFields.jsx'
import { StaleDataNotice } from '../components/StaleDataNotice.jsx'
import { isStaleData, useStaleReload } from '../components/staleData.js'
import { mergeScope, scopeChangesLabel, scopeOf } from '../components/billingFormReload.js'
import { dateLabel, errorMessage } from '../components/billingPresentation.js'
import { normalizeApartmentCode } from '../data/normalizeApartmentCode.js'

function monthBounds(value) {
  if (!/^\d{4}-\d{2}$/.test(value)) return ['', '']
  const [year, month] = value.split('-').map(Number)
  const nextYear = month === 12 ? year + 1 : year
  const nextMonth = month === 12 ? 1 : month + 1
  return [value + '-01', `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`]
}

function ApartmentPicker({ rows, selected, onChange }) {
  const [query, setQuery] = useState('')
  const visible = rows.filter(({ code }) => normalizeApartmentCode(code).includes(normalizeApartmentCode(query)))
  return (
    <div className="period-picker">
      <Field label="Tìm theo mã căn hộ" name="targetSearch">{(props) =>
        <input {...props} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.preventDefault()
          }} />}</Field>
      <div className="billing-actions period-picker-actions">
        <button type="button" className="button button--secondary"
          disabled={!visible.some(({ id }) => !selected.includes(id))}
          onClick={() => onChange([...new Set([...selected, ...visible.map(({ id }) => id)])])}>
          Chọn tất cả kết quả
        </button>
        <button type="button" className="button button--secondary"
          disabled={!visible.some(({ id }) => selected.includes(id))}
          onClick={() => {
            const visibleIds = new Set(visible.map(({ id }) => id))
            onChange(selected.filter((id) => !visibleIds.has(id)))
          }}>
          Bỏ chọn kết quả
        </button>
      </div>
      <p role="status">Đã chọn {selected.length} căn · {visible.length} kết quả</p>
      {visible.length ? <div className="billing-checklist">{visible.map(({ id, code }) =>
        <label key={id} className="billing-checkbox">
          <input type="checkbox" checked={selected.includes(id)}
            onChange={(event) => onChange(event.target.checked ? [...selected, id] : selected.filter((item) => item !== id))} />
          {code}
        </label>)}</div> : <p>Không có căn hộ khớp mã tìm kiếm.</p>}
    </div>
  )
}

function PeriodForm({ period, onSaved, onCancel, onReload, onReloaded }) {
  const fees = useBillingData(billingRoutes.fees)
  const apartments = useBillingData(billingRoutes.apartments)
  const { save, saving, error, clearError } = useBillingSave()
  const [month, setMonth] = useState(period?.periodCode ?? '')
  const [assignments, setAssignments] = useState(() => scopeOf(period))
  const firstField = useRef(null)
  useEffect(() => { firstField.current?.focus() }, [])
  // QĐ-V2-07: the period read when the form opened; it changes only when the user reloads after STALE_DATA.
  const [opened, setOpened] = useState(period)
  const [reloadedNote, setReloadedNote] = useState('')
  const stale = isStaleData(error)
  const staleReload = useStaleReload((signal) => loadBilling(`${billingRoutes.periods}/${period.id}`, signal), (fresh) => {
    setAssignments((current) => mergeScope(current, scopeOf(opened), scopeOf(fresh)))
    setOpened(fresh)
    // The other user may have used a fee or an apartment created after this form opened.
    if (fresh.fees.some(({ id }) => !fees.data?.some((fee) => fee.id === id))) fees.reload()
    if (fresh.fees.some(({ targets }) => targets.some(({ id }) => !apartments.data?.some((row) => row.id === id)))) {
      apartments.reload()
    }
    clearError()
    const changes = scopeChangesLabel(opened, fresh)
    setReloadedNote('Đã tải dữ liệu mới: phạm vi trên máy chủ gồm '
      + (fresh.fees.map((fee) => `${fee.code} (${fee.targets.length} căn)`).join(', ') || 'không loại phí nào')
      + (changes && `. Người khác vừa đổi: ${changes}`)
      + '. Phần bạn đã thêm hoặc bỏ vẫn giữ nguyên; kiểm tra lại rồi lưu.')
    onReloaded?.()
  })
  const scopeErrorId = useId()
  const [start, end] = period ? [period.startsOn, period.endsBefore] : monthBounds(month)
  const availableFees = fees.data?.filter((fee) => fee.active || assignments.has(fee.id)) ?? []
  const canSubmit = assignments.size > 0 && [...assignments].every(([feeId, targets]) =>
    targets.length > 0 && availableFees.some((fee) => fee.id === feeId && fee.active))
    && !!apartments.data?.length && !apartments.error && !fees.error && !apartments.loading && !fees.loading
  const reloadRequired = ['PERIOD_CLOSED', 'PERIOD_SCOPE_LOCKED', 'PERIOD_SCOPE_CHANGED'].includes(error?.code)
  const readingRemovalRequired = error?.code === 'READING_REMOVAL_CONFIRMATION_REQUIRED'
  const readingRemovalCount = error?.readingRemovalCount

  function setTargets(feeId, targets) {
    if (readingRemovalRequired) clearError()
    setAssignments((current) => {
      const next = new Map(current)
      if (targets) next.set(feeId, targets)
      else next.delete(feeId)
      return next
    })
  }

  function savePeriod(confirmedReadingRemovalCount) {
    if (saving || !canSubmit || reloadRequired || stale) return
    setReloadedNote('')
    const fees = [...assignments].map(([feeTypeId, apartmentIds]) => ({ feeTypeId, apartmentIds }))
    if (period) {
      save((signal) => billingRequest(`${billingRoutes.periods}/${period.id}/scope`, 'PATCH',
        { scopeVersion: opened.scopeVersion, version: opened.version, fees, confirmedReadingRemovalCount },
        signal), onSaved)
    } else {
      save((signal) => billingRequest(billingRoutes.periods, 'POST',
        { periodCode: month, startsOn: start, endsBefore: end, fees }, signal), onSaved)
    }
  }

  function submit(event) {
    event.preventDefault()
    if (!readingRemovalRequired) savePeriod()
  }

  return (
    <form className="billing-form" onSubmit={submit}>
      <h3 ref={period ? firstField : undefined} tabIndex={period ? -1 : undefined}>
        {period ? `Sửa phạm vi kỳ ${period.periodCode}` : 'Tạo kỳ thu'}
      </h3>
      <fieldset disabled={saving} className="billing-grid">
        <Field label="Tháng thu" name="periodCode" error={error}>{(props) =>
          <input {...props} ref={period ? undefined : firstField} type="month" min="1000-01" max="9999-11"
            value={month} required readOnly={!!period}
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
          ? <BillingNotice>Đang tải danh mục phí…</BillingNotice> : !availableFees.length
            ? <BillingNotice>Chưa có loại phí đang áp dụng.</BillingNotice> : availableFees.map((fee) => (
              <div key={fee.id} className="billing-scope-item">
                <label className="billing-checkbox">
                  <input type="checkbox" checked={assignments.has(fee.id)} onChange={(event) =>
                    setTargets(fee.id, event.target.checked ? [] : null)} />
                  {fee.code} · {fee.name}{!fee.active && ' · Ngừng áp dụng'}
                </label>
                {assignments.has(fee.id) && <fieldset className="billing-targets">
                  <legend>Căn hộ áp dụng · {fee.code}</legend>
                  <DataState resource={apartments} loading="Đang tải căn hộ…" empty="Chưa có căn hộ.">{(rows) =>
                    <ApartmentPicker rows={rows} selected={assignments.get(fee.id)}
                      onChange={(ids) => setTargets(fee.id, ids)} />}
                  </DataState>
                </fieldset>}
              </div>
            ))}
      </fieldset>
      {stale ? <StaleDataNotice onReload={staleReload.reload} reloading={staleReload.reloading} failed={staleReload.failed} />
        : error && !['periodCode', 'startsOn', 'endsBefore', 'fees'].includes(error.field) && <BillingNotice error={error} />}
      {reloadedNote && <BillingNotice>{reloadedNote}</BillingNotice>}
      <div className="billing-actions">
        {reloadRequired ? <button className="button button--secondary" type="button" onClick={onReload}>Đóng và tải lại</button>
          : readingRemovalRequired ? <button className="button button--primary" type="button"
            disabled={saving || !canSubmit || readingRemovalCount === undefined}
            onClick={() => savePeriod(readingRemovalCount)}>
            {readingRemovalCount === 0 ? 'Lưu phạm vi' : `Xác nhận xóa ${readingRemovalCount ?? ''} chỉ số và lưu`}
          </button>
            : <button className="button button--primary" disabled={saving || !canSubmit || stale}>
              {saving ? 'Đang lưu…' : period ? 'Lưu phạm vi' : 'Lưu kỳ thu'}
            </button>}
        <button className="button button--secondary" disabled={saving} type="button" onClick={onCancel}>Hủy</button>
      </div>
    </form>
  )
}

function ClosePeriodDialog({ period, onClose, onClosed, onStale }) {
  const dialog = useRef(null)
  const titleId = useId()
  const latest = useBillingData(`${billingRoutes.periods}/${period.id}`)
  const { save, saving, error } = useBillingSave()
  const notIssued = latest.data?.fees.filter((fee) => fee.active && !fee.issued && fee.targets.length > 0) ?? []
  const canConfirm = latest.data?.status === 'OPEN' && !saving
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal() }, [])

  function confirm() {
    if (!canConfirm) return
    save(() => closePeriod(period.id, notIssued.map((fee) => fee.id)).catch((failure) => {
      if (failure?.status === 409 || failure?.status === 404) {
        latest.reload()
        onStale()
      }
      throw failure
    }), () => {
      dialog.current?.close()
      onClosed(period)
    })
  }

  return (
    <dialog ref={dialog} className="billing-dialog" aria-labelledby={titleId} onClose={onClose}
      onCancel={(event) => { if (saving) event.preventDefault() }}>
      <h2 id={titleId}>Đóng kỳ {period.periodCode}?</h2>
      <p>
        Sau khi đóng: không phát hành thêm, không sửa phạm vi và không mở lại được. Khoản đã phát hành vẫn ghi thu
        và hủy lần thu được.
      </p>
      {latest.loading && <BillingNotice>Đang kiểm tra phí chưa phát hành…</BillingNotice>}
      {latest.error && <BillingNotice error={latest.error} onRetry={latest.reload} />}
      {latest.data?.status === 'CLOSED' && <BillingNotice>Kỳ thu đã đóng.</BillingNotice>}
      {latest.data?.status === 'OPEN' && (notIssued.length > 0
        ? <p>Chưa phát hành: {notIssued.map((fee) => fee.code).join(', ')}. Đóng kỳ rồi sẽ không phát hành được nữa.</p>
        : <p>Không còn loại phí đang áp dụng nào chưa phát hành.</p>)}
      {error && <BillingNotice error={error} />}
      <div className="billing-actions">
        <button type="button" autoFocus className="button button--secondary" disabled={saving}
          onClick={() => dialog.current.close()}>Hủy</button>
        <button type="button" className="button button--primary" disabled={!canConfirm} onClick={confirm}>
          {saving ? 'Đang đóng kỳ…' : 'Xác nhận đóng kỳ'}
        </button>
      </div>
    </dialog>
  )
}

export function BillingPeriodsPage({ role }) {
  const periods = useBillingData(billingRoutes.periods)
  const [editor, setEditor] = useState(null)
  const [notice, setNotice] = useState('')
  const [closing, setClosing] = useState(null)
  const canWrite = role === 'BQL'
  const editorTrigger = useRef(null)
  const listTitle = useRef(null)
  useEffect(() => {
    if (editor || periods.loading || !editorTrigger.current) return
    const trigger = document.getElementById(editorTrigger.current) ?? listTitle.current
    trigger?.focus()
    editorTrigger.current = null
  }, [editor, periods.loading])

  function openEditor(event, period = null) {
    editorTrigger.current = event.currentTarget.id
    setNotice('')
    setEditor({ period })
  }

  return (
    <div className="page-container billing-page">
      <header className="page-heading"><div><h1>Kỳ thu</h1><p className="page-description">Xem thời gian và phạm vi tính phí theo tháng.</p></div></header>
      <section className="content-card">
        <div className="card-header"><h2 ref={listTitle} tabIndex={-1}>Danh sách kỳ thu</h2>
          {canWrite && !editor && !periods.loading && <button id="create-period" className="button button--primary" type="button"
            onClick={(event) => openEditor(event)}>Tạo kỳ thu</button>}
        </div>
        {notice && <BillingNotice>{notice}</BillingNotice>}
        {editor && <PeriodForm period={editor.period} onCancel={() => setEditor(null)} onReloaded={periods.reload} onReload={() => {
          setEditor(null)
          periods.reload()
        }} onSaved={(period) => {
          setNotice(editor.period ? `Đã cập nhật phạm vi kỳ ${period.periodCode}.` : `Đã tạo kỳ thu ${period.periodCode}.`)
          setEditor(null)
          periods.reload()
        }} />}
        <DataState resource={periods} loading="Đang tải kỳ thu…" empty="Chưa có kỳ thu.">{(rows) => (
          <div className="table-scroll" role="region" aria-label="Bảng kỳ thu" tabIndex={0}><table className="data-table billing-table">
            <thead><tr><th scope="col">Kỳ thu</th><th scope="col">Bắt đầu</th><th scope="col">Đến trước</th>
              <th scope="col">Trạng thái</th><th scope="col">Phạm vi áp dụng</th>
              {canWrite && <th scope="col">Thao tác</th>}</tr></thead>
            <tbody>{rows.map((period) => <tr key={period.id}>
              <th scope="row">{period.periodCode}</th><td>{dateLabel(period.startsOn)}</td><td>{dateLabel(period.endsBefore)}</td>
              <td><span className={`billing-status billing-status--${period.status === 'OPEN' ? 'active' : 'closed'}`}>
                {period.status === 'OPEN' ? 'Đang mở' : 'Đã đóng'}
              </span></td>
              <td>{period.fees.length ? <ul className="billing-list">{period.fees.map((fee) => <li key={fee.id}>
                {fee.code} · {fee.targets.map((target) => target.code).join(', ') || 'Chưa có căn hộ'}
              </li>)}</ul> : 'Chưa có phí'}</td>
              {canWrite && <td>{period.status !== 'OPEN' ? 'Kỳ đã đóng' : <div className="billing-row-actions">
                {period.fees.some((fee) => fee.issued)
                  ? <span>Đã khóa phạm vi</span> : <button id={`edit-period-${period.id}`} type="button"
                    className="button button--secondary" disabled={!!editor || periods.loading}
                    onClick={(event) => openEditor(event, period)}>Sửa phạm vi</button>}
                <button type="button" className="button button--secondary" disabled={!!editor || periods.loading}
                  aria-label={`Đóng kỳ ${period.periodCode}`}
                  onClick={() => { setNotice(''); setClosing(period) }}>Đóng kỳ</button>
              </div>}</td>}
            </tr>)}</tbody>
          </table></div>
        )}</DataState>
        {closing && <ClosePeriodDialog period={closing} onClose={() => setClosing(null)} onStale={periods.reload}
          onClosed={(period) => {
            setNotice(`Đã đóng kỳ ${period.periodCode}.`)
            periods.reload()
            // The button that opened the dialog is about to disappear.
            listTitle.current?.focus()
          }} />}
      </section>
    </div>
  )
}
