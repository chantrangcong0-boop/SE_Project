import { useEffect, useMemo, useRef, useState } from 'react'
import { billingRequest, billingRoutes, recordPayment, useBillingData } from '../api/billingApi.js'
import { BillingNotice, DataState, Field } from '../components/BillingFields.jsx'
import {
  area, dateLabel, hasIssuableItems, issuedTime, methodLabel, money, perUnit, quantityLabel, totalReceivables, usesQuantity,
} from '../components/billingPresentation.js'
import { Icon } from '../components/Icon.jsx'
import { PaymentFormDialog } from '../components/payment/PaymentFormDialog.jsx'
import { PaymentHistoryPanel } from '../components/payment/PaymentHistoryPanel.jsx'
import { UtilityReadingsPanel } from '../components/UtilityReadingsPanel.jsx'
import { isAlreadyRecorded, isOverBalance, isUnresolvedFailure } from '../components/payment/paymentAmount.js'
import {
  canRecordPayment, indexBalances, paymentReceivable, paymentStatusText, paymentSuccessMessage,
} from '../components/payment/paymentBalance.js'
import { ReceiptModal } from '../components/payment/ReceiptModal.jsx'
import { normalizeApartmentCode } from '../data/normalizeApartmentCode.js'

function ReceivablesList({ resource, balances, code, role, onRefreshPeriod, refreshing }) {
  const canRecord = role === 'ACCOUNTANT'
  const [apartmentQuery, setApartmentQuery] = useState('')
  const [feeFilter, setFeeFilter] = useState('')
  const [selected, setSelected] = useState(null)
  const [recordedNotice, setRecordedNotice] = useState('')
  const noticeBox = useRef(null)
  const [history, setHistory] = useState(null)
  const [historyKey, setHistoryKey] = useState(0)
  const [receiptId, setReceiptId] = useState(null)
  const historyBox = useRef(null)
  const card = useRef(null)
  const byId = useMemo(() => indexBalances(balances.data), [balances.data])
  // While balances reload the form keeps the numbers it was opened with; once they arrive it shows the fresh ones.
  const current = selected && (byId.get(selected.id) ?? selected.balance)
  useEffect(() => { if (recordedNotice) noticeBox.current?.focus() }, [recordedNotice])
  useEffect(() => { if (history) historyBox.current?.focus() }, [history])

  // Balances and history describe the same payments, so they are always re-read together. A message with the old
  // amount still owed would contradict what comes back, so it goes too.
  function reloadPayments() {
    setRecordedNotice('')
    balances.reload()
    setHistoryKey((key) => key + 1)
  }

  function closeHistory() {
    // Row buttons are re-created when the list reloads, so look the opener up again.
    card.current.querySelector(`[data-history="${history.id}"]`)?.focus()
    setHistory(null)
  }

  async function submitPayment({ amountVndExact, clientRequestId, paymentMethod }) {
    const target = selected
    try {
      const result = await recordPayment(target.id, { amountVndExact, clientRequestId, paymentMethod })
      reloadPayments()
      setRecordedNotice(paymentSuccessMessage(result, target.balance))
    } catch (error) {
      // The numbers on screen may be stale (over balance, already recorded) or the outcome unknown: re-read them.
      if (isOverBalance(error) || isAlreadyRecorded(error) || isUnresolvedFailure(error)) reloadPayments()
      throw error
    }
  }

  return (
    <section className="content-card" ref={card}>
      <div className="card-header"><div><h2>Khoản phải thu đã phát hành</h2><p>Kỳ {code}</p></div>
        <button className="button button--secondary" type="button" onClick={() => { onRefreshPeriod(); resource.reload(); reloadPayments() }}
          disabled={refreshing || resource.loading || balances.loading}>Tải lại</button>
      </div>
      {recordedNotice && <div ref={noticeBox} tabIndex={-1}><BillingNotice>{recordedNotice}</BillingNotice></div>}
      {balances.error && <BillingNotice error={balances.error} onRetry={reloadPayments}>
        Chưa tải được số đã thu và số còn nợ, nên chưa thể ghi thu.
      </BillingNotice>}
      <DataState resource={resource} loading="Đang tải khoản phải thu…" empty="Kỳ này chưa có khoản phải thu.">{(rows) => {
        const total = totalReceivables(rows)
        const feeCodes = [...new Set(rows.map((row) => row.feeCode))].sort()
        const filtered = rows.filter((row) => normalizeApartmentCode(row.apartmentCode).includes(normalizeApartmentCode(apartmentQuery))
          && (!feeFilter || row.feeCode === feeFilter))
        return <>
          <dl className="billing-summary">
            <div><dt>Số khoản của kỳ</dt><dd>{rows.length}</dd></div>
            <div><dt>Tổng phải thu của kỳ</dt><dd>{money(total)}</dd></div>
          </dl>
          <div className="billing-form billing-list-filters">
            <div className="billing-grid">
              <Field label="Tìm căn hộ trong danh sách" name="apartmentQuery">{(props) =>
                <input {...props} type="search" value={apartmentQuery} onChange={(event) => setApartmentQuery(event.target.value)} />}</Field>
              <Field label="Lọc loại phí trong danh sách" name="feeFilter">{(props) =>
                <select {...props} value={feeFilter} onChange={(event) => setFeeFilter(event.target.value)}>
                  <option value="">Tất cả loại phí</option>
                  {feeCodes.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>}</Field>
            </div>
            {(apartmentQuery || feeFilter) && <p role="status">Hiển thị {filtered.length}/{rows.length} khoản của kỳ.</p>}
          </div>
          {filtered.length ? <div className="table-scroll" role="region" aria-label="Bảng khoản đã phát hành" tabIndex={0}><table className="data-table billing-table billing-table--payments">
            <thead><tr><th scope="col">Căn hộ</th><th scope="col">Loại phí</th><th scope="col">Số phải thu</th>
              <th scope="col">Đã thu</th><th scope="col">Còn nợ</th><th scope="col">Trạng thái</th>
              <th scope="col">Thanh toán</th>
              <th scope="col">Dữ liệu lúc phát hành</th></tr></thead>
            <tbody>{filtered.map((row) => {
              const balance = byId.get(row.id)
              return <tr key={row.id}>
              <th scope="row">{row.apartmentCode}</th><td>{row.feeCode}</td><td className="billing-money">{money(row.amountVndExact)}</td>
              <td className="billing-money">{balance ? money(balance.paidVndExact) : '—'}</td>
              <td className="billing-money">{balance ? money(balance.remainingVndExact) : '—'}</td>
              <td><span className={balance?.paymentStatus === 'PAID' ? 'billing-status billing-status--active' : 'billing-status'}>
                {paymentStatusText(balance, balances.loading)}</span></td>
              <td><div className="billing-row-actions">
                {canRecordPayment(role, balance) && <button type="button" className="button button--secondary"
                  aria-label={`Ghi thu ${row.apartmentCode} · ${row.feeCode}`}
                  onClick={() => { setRecordedNotice(''); setSelected({ id: row.id, balance }) }}>Ghi thu</button>}
                <button type="button" className="button button--secondary" aria-expanded={history?.id === row.id}
                  data-history={row.id}
                  aria-label={`Lịch sử ${row.apartmentCode} · ${row.feeCode}`}
                  onClick={() => setHistory({ id: row.id, label: `${row.apartmentCode} · ${row.feeCode}` })}>Lịch sử</button>
              </div></td>
              <td><details><summary>Chi tiết {row.apartmentCode} · {row.feeCode}</summary><dl className="billing-detail">
                <dt>Cách tính</dt><dd>{methodLabel(row.calculationMethod)}</dd>
                {usesQuantity(row.calculationMethod) ? <><dt>Số lượng</dt><dd>{quantityLabel(row.quantity)}</dd></>
                  : <><dt>Diện tích</dt><dd>{area(row.areaM2)}</dd></>}
                <dt>Đơn giá</dt><dd>{money(row.unitPriceVnd)}{perUnit(row.calculationMethod)}</dd>
                <dt>Phát hành lúc</dt><dd>{issuedTime(row.issuedAt)}</dd>
                <dt>Người phát hành</dt><dd>Tài khoản #{row.issuedBy}</dd>
              </dl></details></td>
            </tr>})}</tbody>
          </table></div> : <BillingNotice>Không có khoản phải thu khớp bộ lọc.</BillingNotice>}
        </>
      }}</DataState>
      {history && <div className="billing-history" ref={historyBox} tabIndex={-1}>
        <div className="billing-history-heading"><strong>{history.label}</strong>
          <button type="button" className="button button--secondary" onClick={closeHistory}>Đóng lịch sử</button>
        </div>
        <PaymentHistoryPanel key={history.id} receivableId={history.id} refreshKey={historyKey}
          onSelectPayment={setReceiptId} canVoid={canRecord}
          onPaymentsChanged={reloadPayments} />
      </div>}
      <ReceiptModal paymentId={receiptId} open={receiptId !== null} onClose={() => setReceiptId(null)} />
      {canRecord && <PaymentFormDialog receivable={current ? paymentReceivable(current) : null} open={!!selected}
        onClose={() => setSelected(null)} onSubmit={submitPayment} />}
    </section>
  )
}

function Preview({ data, onIssue, pending }) {
  const title = useRef(null)
  useEffect(() => { title.current?.focus() }, [data])
  return (
    <section className="content-card" aria-labelledby="receivable-preview">
      <div className="card-header"><div><h2 id="receivable-preview" ref={title} tabIndex={-1}
        aria-describedby="receivable-rate-date">Bản tính trước</h2>
        <p>{data.periodCode} · {data.feeCode} · {money(data.unitPriceVnd)}{perUnit(data.calculationMethod)}</p>
        <p id="receivable-rate-date">Ngày áp giá {dateLabel(data.rateDate)} · Theo ngày thực hiện, giờ Việt Nam</p>
      </div></div>
      <dl className="billing-summary">
        <div><dt>Số căn tính được</dt><dd>{data.items.length}</dd></div>
        <div><dt>Tổng dòng hợp lệ</dt><dd>{money(data.totalVndExact)}</dd></div>
      </dl>
      {!!data.issues.length && <div className="billing-notice billing-notice--error" role="alert">
        <div><strong>Cần xử lý các dòng sau trước khi phát hành.</strong><ul className="billing-list">
          {data.issues.map((issue) => <li key={issue.apartmentId}>{issue.apartmentCode} · {issue.message}</li>)}
        </ul></div>
      </div>}
      {!!data.items.length && <div className="table-scroll" role="region" aria-label="Bảng tính trước" tabIndex={0}><table className="data-table billing-table">
        <thead><tr><th scope="col">Căn hộ</th>
          <th scope="col">{usesQuantity(data.calculationMethod) ? 'Số lượng tính phí' : 'Diện tích tính phí'}</th>
          <th scope="col">Số phải thu</th></tr></thead>
        <tbody>{data.items.map((item) => <tr key={item.apartmentId}><th scope="row">{item.apartmentCode}</th>
          <td>{usesQuantity(data.calculationMethod) ? quantityLabel(item.quantity) : area(item.areaM2)}</td>
          <td>{money(item.amountVndExact)}</td></tr>)}</tbody>
      </table></div>}
      {!!data.skipped?.length && <details className="billing-skipped"><summary>
        {data.skipped.length} căn không phát sinh tiền</summary><ul className="billing-list">
        {data.skipped.map((skip) => <li key={skip.apartmentId}>{skip.apartmentCode} · {skip.reason}</li>)}
      </ul></details>}
      {!data.items.length && !data.issues.length && <p>Không có khoản phải thu để phát hành.</p>}
      {onIssue && hasIssuableItems(data) && <div className="billing-actions billing-preview-actions">
        <button type="button" className="button button--primary" disabled={!!pending}
          onClick={onIssue}>Phát hành khoản phải thu<Icon name="arrowRight" size={17} /></button>
      </div>}
    </section>
  )
}

export function ReceivablesPage({ role, selectedPeriodId, selectedFeeId, onSelectionChange }) {
  // Keep the list mounted while refreshing the period so its filters and history are preserved.
  const periods = useBillingData(billingRoutes.periods, { keepPrevious: true })
  const period = periods.data?.find((item) => item.id === selectedPeriodId)
  const fee = period?.fees.find((item) => item.id === selectedFeeId)
  const rows = useBillingData(period ? `${billingRoutes.receivables}?periodId=${period.id}` : null)
  const balances = useBillingData(period ? `${billingRoutes.balances}?periodId=${period.id}` : null)
  const canIssue = role === 'BQL' || role === 'ACCOUNTANT'
  const [calculation, setPreview] = useState(null)
  const [readingsRevision, setReadingsRevision] = useState(0)
  const [hasPendingReadings, setHasPendingReadings] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState('')
  const inFlight = useRef(null)
  const dialog = useRef(null)
  const feedback = useRef(null)
  useEffect(() => () => inFlight.current?.abort(), [])
  useEffect(() => {
    if (!pending && (notice || error)) feedback.current?.focus()
  }, [pending, notice, error])
  const selection = { periodId: period?.id, feeTypeId: fee?.id }
  const preview = calculation && calculation.periodId === selection.periodId
    && calculation.feeTypeId === selection.feeTypeId ? calculation : null
  const eligible = !!(canIssue && !periods.loading && period?.status === 'OPEN' && fee?.active && fee.targets.length && !fee.issued)

  function clearSelectionResult() {
    setPreview(null)
    setError(null)
    setNotice('')
  }

  function refreshPeriod() {
    clearSelectionResult()
    periods.reload()
    setReadingsRevision((current) => current + 1)
  }

  async function send(action) {
    if (!eligible || inFlight.current || (action === 'issue' && (hasPendingReadings || !hasIssuableItems(preview)))) return
    const controller = new AbortController()
    inFlight.current = controller
    setPending(action)
    setError(null)
    setNotice('')
    if (action === 'preview') setPreview(null)
    try {
      const body = action === 'preview' ? selection : { ...selection, previewKey: preview.previewKey }
      const data = await billingRequest(`${billingRoutes.receivables}/${action}`, 'POST', body, controller.signal)
      if (controller.signal.aborted) return
      if (action === 'preview') {
        setPreview(data)
      } else {
        setPreview(null)
        rows.reload()
        balances.reload()
        periods.reload()
        setNotice(`Đã phát hành ${data.length} khoản cho kỳ ${period.periodCode}.`)
      }
    } catch (failure) {
      if (controller.signal.aborted) return
      setError(failure)
      if (failure.code === 'ALREADY_ISSUED') {
        rows.reload()
        balances.reload()
        periods.reload()
      }
      if (action === 'issue') setPreview(null)
    } finally {
      if (!controller.signal.aborted) {
        if (action === 'issue') dialog.current?.close()
        setPending('')
      }
      inFlight.current = null
    }
  }

  return (
    <div className="page-container billing-page">
      <header className="page-heading"><div><h1>Khoản phải thu</h1><p className="page-description">Xem trước, phát hành và tra cứu theo kỳ thu.</p></div></header>
      <section className="content-card">
        <div className="card-header"><h2>Chọn kỳ và loại phí</h2></div>
        <DataState resource={periods} loading="Đang tải kỳ thu…" empty="Chưa có kỳ thu.">{(options) => (
          <div className="billing-form">
            <fieldset className="billing-grid" disabled={!!pending || periods.loading}>
              <Field label="Kỳ thu" name="periodId">{(props) => <select {...props} value={period?.id ?? ''}
                onChange={(event) => { onSelectionChange(event.target.value); clearSelectionResult() }}>
                <option value="">Chọn kỳ thu</option>{options.map((item) => <option key={item.id} value={item.id}>
                  {item.periodCode} · {item.status === 'OPEN' ? 'Đang mở' : 'Đã đóng'}
                </option>)}
              </select>}</Field>
              <Field label="Loại phí áp dụng" name="feeTypeId">{(props) => <select {...props} value={fee?.id ?? ''}
                disabled={!period?.fees.length} onChange={(event) => {
                  onSelectionChange(period.id, event.target.value)
                  clearSelectionResult()
                }}>
                <option value="">Chọn loại phí</option>{period?.fees.map((item) => <option key={item.id} value={item.id}>
                  {item.code} · {item.name}
                </option>)}
              </select>}</Field>
            </fieldset>
            {period && <p>Kỳ {period.periodCode} · {dateLabel(period.startsOn)} đến trước {dateLabel(period.endsBefore)}</p>}
            {selectedPeriodId && !period && <p role="status">Không tìm thấy kỳ thu trong liên kết.</p>}
            {period && selectedFeeId && !fee && <p role="status">Loại phí trong liên kết không còn áp dụng cho kỳ này.</p>}
            {period && !period.fees.length && <p>Kỳ này chưa có loại phí áp dụng.</p>}
            {fee && <p>Phạm vi {fee.targets.length} căn hộ{fee.targets.length ? ` · ${fee.targets.map((item) => item.code).join(', ')}` : ''}</p>}
            {fee?.issued && <p>Loại phí đã phát hành cho kỳ này.</p>}
            {fee && !fee.active && <p>Loại phí đã ngừng áp dụng.</p>}
            {canIssue && <div className="billing-actions">
              <button type="button" className="button button--primary" disabled={!eligible || !!pending || periods.loading}
                onClick={() => send('preview')}>{pending === 'preview' ? 'Đang tính…' : 'Xem trước'}</button>
            </div>}
          </div>
        )}</DataState>
        {(notice || error) && <div ref={feedback} tabIndex={-1}>
          {error ? <BillingNotice error={error} /> : <BillingNotice>{notice}</BillingNotice>}
        </div>}
      </section>
      {fee?.calculationMethod === 'per_unit' && period && <UtilityReadingsPanel key={`${period.id}-${fee.id}`}
        periodId={period.id} feeTypeId={fee.id} editable={eligible} refreshRevision={readingsRevision}
        onPendingChange={setHasPendingReadings} onSaved={() => setPreview(null)} />}
      {preview && <Preview data={preview} pending={pending}
        onIssue={eligible && !hasPendingReadings ? () => dialog.current.showModal() : null} />}
      {period && <ReceivablesList key={period.id} resource={rows} balances={balances} code={period.periodCode} role={role}
        refreshing={!!pending || periods.loading} onRefreshPeriod={refreshPeriod} />}
      <dialog ref={dialog} className="billing-dialog" aria-labelledby="issue-confirmation"
        onCancel={(event) => { if (inFlight.current) event.preventDefault() }}>
        <h2 id="issue-confirmation">Xác nhận phát hành</h2>
        {preview && <p>Kỳ {preview.periodCode} · {preview.feeCode} · {preview.items.length} khoản · {money(preview.totalVndExact)}
          <br />Ngày áp giá {dateLabel(preview.rateDate)}</p>}
        <div className="billing-actions">
          <button type="button" autoFocus className="button button--secondary" disabled={!!pending}
            onClick={() => dialog.current.close()}>Hủy</button>
          <button type="button" className="button button--primary"
            disabled={!!pending || hasPendingReadings || !hasIssuableItems(preview)}
            onClick={() => send('issue')}>{pending === 'issue' ? 'Đang phát hành…' : 'Xác nhận phát hành'}</button>
        </div>
      </dialog>
    </div>
  )
}
