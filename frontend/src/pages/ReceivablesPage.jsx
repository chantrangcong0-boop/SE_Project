import { useRef, useState } from 'react'
import { billingRequest, billingRoutes, useBillingData } from '../api/billingApi.js'
import { BillingNotice, DataState, Field } from '../components/BillingFields.jsx'
import { area, dateLabel, issuedTime, methodLabel, money } from '../components/billingPresentation.js'
import { Icon } from '../components/Icon.jsx'

function ReceivablesList({ resource, code }) {
  return (
    <section className="content-card">
      <div className="card-header"><div><h2>Khoản phải thu đã phát hành</h2><p>Kỳ {code}</p></div>
        <button className="button button--secondary" type="button" onClick={resource.reload}
          disabled={resource.loading}>Tải lại</button>
      </div>
      <DataState resource={resource} loading="Đang tải khoản phải thu…" empty="Kỳ này chưa có khoản phải thu.">{(rows) => {
        const total = rows.reduce((sum, row) => sum + BigInt(row.amountVndExact), 0n)
        return <>
          <dl className="billing-summary">
            <div><dt>Số khoản của kỳ</dt><dd>{rows.length}</dd></div>
            <div><dt>Tổng phải thu của kỳ</dt><dd>{money(total)}</dd></div>
          </dl>
          <div className="table-scroll"><table className="data-table billing-table">
            <thead><tr><th scope="col">Căn hộ</th><th scope="col">Loại phí</th><th scope="col">Số phải thu</th>
              <th scope="col">Trạng thái</th><th scope="col">Dữ liệu lúc phát hành</th></tr></thead>
            <tbody>{rows.map((row) => <tr key={row.id}>
              <th scope="row">{row.apartmentCode}</th><td>{row.feeCode}</td><td>{money(row.amountVndExact)}</td>
              <td><span className="billing-status">{row.status === 'UNPAID' ? 'Chưa thanh toán' : row.status}</span></td>
              <td><details><summary>Chi tiết {row.apartmentCode} · {row.feeCode}</summary><dl className="billing-detail">
                <dt>Cách tính</dt><dd>{methodLabel(row.calculationMethod)}</dd>
                <dt>Diện tích</dt><dd>{area(row.areaM2)}</dd>
                <dt>Đơn giá</dt><dd>{money(row.unitPriceVnd)}{row.calculationMethod === 'per_m2' ? '/m²' : '/căn'}</dd>
                <dt>Phát hành lúc</dt><dd>{issuedTime(row.issuedAt)}</dd>
              </dl></details></td>
            </tr>)}</tbody>
          </table></div>
        </>
      }}</DataState>
    </section>
  )
}

function Preview({ data, onIssue, pending }) {
  return (
    <section className="content-card">
      <div className="card-header"><div><h2>Bản tính trước</h2>
        <p>{data.periodCode} · {data.feeCode} · {money(data.unitPriceVnd)}{data.calculationMethod === 'per_m2' ? '/m²' : '/căn'}</p>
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
      {!!data.items.length && <div className="table-scroll"><table className="data-table billing-table">
        <thead><tr><th scope="col">Căn hộ</th><th scope="col">Diện tích tính phí</th><th scope="col">Số phải thu</th></tr></thead>
        <tbody>{data.items.map((item) => <tr key={item.apartmentId}><th scope="row">{item.apartmentCode}</th>
          <td>{area(item.areaM2)}</td><td>{money(item.amountVndExact)}</td></tr>)}</tbody>
      </table></div>}
      {onIssue && !data.issues.length && <div className="billing-actions billing-preview-actions">
        <button type="button" className="button button--primary" disabled={!!pending}
          onClick={onIssue}>Phát hành khoản phải thu<Icon name="arrowRight" size={17} /></button>
      </div>}
    </section>
  )
}

export function ReceivablesPage({ role, initialPeriodId }) {
  const periods = useBillingData(billingRoutes.periods)
  const [periodId, setPeriodId] = useState(initialPeriodId == null ? '' : String(initialPeriodId))
  const [feeId, setFeeId] = useState('')
  const period = periods.data?.find((item) => String(item.id) === periodId)
  const fee = period?.fees.find((item) => String(item.id) === feeId)
  const rows = useBillingData(period ? `${billingRoutes.receivables}?periodId=${period.id}` : null)
  const canIssue = role === 'BQL' || role === 'ACCOUNTANT'
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState('')
  const inFlight = useRef(false)
  const dialog = useRef(null)
  const selection = { periodId: period?.id, feeTypeId: fee?.id }
  const eligible = !!(canIssue && period?.status === 'OPEN' && fee?.active && fee.targets.length && !fee.issued)

  function clearSelectionResult() {
    setPreview(null)
    setError(null)
    setNotice('')
  }

  async function send(action) {
    if (!eligible || inFlight.current || (action === 'issue' && (!preview || preview.issues.length))) return
    inFlight.current = true
    setPending(action)
    setError(null)
    setNotice('')
    if (action === 'preview') setPreview(null)
    try {
      const body = action === 'preview' ? selection : { ...selection, previewKey: preview.previewKey }
      const data = await billingRequest(`${billingRoutes.receivables}/${action}`, 'POST', body)
      if (action === 'preview') {
        setPreview(data)
      } else {
        setPreview(null)
        rows.reload()
        periods.reload()
        setNotice(`Đã phát hành ${data.length} khoản cho kỳ ${period.periodCode}.`)
      }
    } catch (failure) {
      setError(failure)
      if (failure.code === 'ALREADY_ISSUED') {
        rows.reload()
        periods.reload()
      }
      if (action === 'issue') setPreview(null)
    } finally {
      if (action === 'issue') dialog.current?.close()
      inFlight.current = false
      setPending('')
    }
  }

  return (
    <div className="page-container billing-page">
      <header className="page-heading"><div><h1>Khoản phải thu</h1><p className="page-description">Xem trước, phát hành và tra cứu theo kỳ thu.</p></div></header>
      <section className="content-card">
        <div className="card-header"><h2>Chọn kỳ và loại phí</h2></div>
        <DataState resource={periods} loading="Đang tải kỳ thu…" empty="Chưa có kỳ thu.">{(options) => (
          <div className="billing-form">
            <fieldset className="billing-grid" disabled={!!pending}>
              <Field label="Kỳ thu" name="periodId">{(props) => <select {...props} value={periodId}
                onChange={(event) => { setPeriodId(event.target.value); setFeeId(''); clearSelectionResult() }}>
                <option value="">Chọn kỳ thu</option>{options.map((item) => <option key={item.id} value={item.id}>
                  {item.periodCode} · {item.status === 'OPEN' ? 'Đang mở' : 'Đã đóng'}
                </option>)}
              </select>}</Field>
              <Field label="Loại phí áp dụng" name="feeTypeId">{(props) => <select {...props} value={feeId}
                disabled={!period?.fees.length} onChange={(event) => { setFeeId(event.target.value); clearSelectionResult() }}>
                <option value="">Chọn loại phí</option>{period?.fees.map((item) => <option key={item.id} value={item.id}>
                  {item.code} · {item.name}
                </option>)}
              </select>}</Field>
            </fieldset>
            {period && <p>Kỳ {period.periodCode} · {dateLabel(period.startsOn)} đến trước {dateLabel(period.endsBefore)}</p>}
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
        {notice && <BillingNotice>{notice}</BillingNotice>}
        {error && <BillingNotice error={error} />}
      </section>
      {preview && <Preview data={preview} pending={pending}
        onIssue={eligible ? () => dialog.current.showModal() : null} />}
      {period && <ReceivablesList resource={rows} code={period.periodCode} />}
      <dialog ref={dialog} className="billing-dialog" aria-labelledby="issue-confirmation"
        onCancel={(event) => { if (inFlight.current) event.preventDefault() }}>
        <h2 id="issue-confirmation">Xác nhận phát hành</h2>
        {preview && <p>Kỳ {preview.periodCode} · {preview.feeCode} · {preview.items.length} khoản · {money(preview.totalVndExact)}</p>}
        <div className="billing-actions">
          <button type="button" autoFocus className="button button--secondary" disabled={!!pending}
            onClick={() => dialog.current.close()}>Hủy</button>
          <button type="button" className="button button--primary" disabled={!!pending}
            onClick={() => send('issue')}>{pending === 'issue' ? 'Đang phát hành…' : 'Xác nhận phát hành'}</button>
        </div>
      </dialog>
    </div>
  )
}
