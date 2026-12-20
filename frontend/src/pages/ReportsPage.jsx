import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { billingRoutes, useBillingData, useBillingSave } from '../api/billingApi.js'
import { fetchPeriodCsv, periodReportRoute } from '../api/reportApi.js'
import { BillingNotice, DataState, Field } from '../components/BillingFields.jsx'
import { Icon } from '../components/Icon.jsx'
import { ReceivableReport } from '../components/ReceivableReport.jsx'
import { reportFilterSummary, reportPdfName, reportPrintedAt } from '../components/reportPrint.js'
import { paymentStatusLabels } from '../components/payment/paymentBalance.js'

const emptyFilters = { apartmentCode: '', feeCode: '', status: '' }

function downloadCsv(blob, periodCode) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `bao-cao-${periodCode}.csv`
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function ReportResults({ periodId, filters, dirty, periodList }) {
  const report = useBillingData(periodReportRoute(periodId, filters))
  const exported = useBillingSave()
  const printRequested = useRef(false)
  const printing = useRef(false)
  const [printedAt, setPrintedAt] = useState(null)
  const [nativePrint, setNativePrint] = useState(false)
  const pdfButton = useRef(null)

  function exportPdf() {
    exported.clearError()
    printRequested.current = true
    setPrintedAt(new Date())
    report.reload()
  }

  useEffect(() => {
    function shortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'p') {
        event.preventDefault()
        if (!document.querySelector('dialog[open]')) pdfButton.current?.click()
      }
    }
    // The browser menu cannot wait for an asynchronous read. Never print a cached balance.
    function beforePrint() {
      if (!printing.current) flushSync(() => setNativePrint(true))
    }
    function afterPrint() {
      setNativePrint(false)
    }
    window.addEventListener('keydown', shortcut)
    window.addEventListener('beforeprint', beforePrint)
    window.addEventListener('afterprint', afterPrint)
    return () => {
      window.removeEventListener('keydown', shortcut)
      window.removeEventListener('beforeprint', beforePrint)
      window.removeEventListener('afterprint', afterPrint)
    }
  }, [])

  // useBillingData only exposes the validated response for the current request.
  useEffect(() => {
    if (!printRequested.current || report.loading) return
    printRequested.current = false
    if (!report.data || dirty) return
    const previousTitle = document.title
    document.title = reportPdfName(report.data.periodCode)
    printing.current = true
    try {
      window.print()
    } finally {
      printing.current = false
      document.title = previousTitle
    }
  }, [report.loading, report.data, dirty])

  function exportCsv() {
    exported.save((signal) => fetchPeriodCsv(periodId, filters, report.data.csvVersion, signal),
      (blob) => downloadCsv(blob, report.data.periodCode))
  }

  if (nativePrint) {
    return <p className="report-printable">Hãy dùng nút Xuất PDF để tải số liệu mới nhất trước khi in.</p>
  }

  return (
    <section className="content-card report-printable" aria-labelledby="period-report-title">
      <div className="report-print-head">
        <h1>Báo cáo kỳ thu {report.data?.periodCode}</h1>
        <p>{reportFilterSummary(filters)}</p>
        {printedAt && <p>Ngày lập: {reportPrintedAt(printedAt)}</p>}
      </div>
      <div className="card-header">
        <div>
          <h2 id="period-report-title">Kết quả báo cáo</h2>
          {exported.error && <BillingNotice error={exported.error}>Không thể xuất CSV.</BillingNotice>}
        </div>
        <div className="billing-actions">
          <button className="button button--secondary" type="button" onClick={() => {
            exported.clearError()
            periodList.reload()
            report.reload()
          }} disabled={periodList.loading || report.loading || exported.saving}>
            <Icon name="refresh" size={17} /> Tải lại
          </button>
          <button className="button button--primary" type="button" onClick={exportCsv}
            disabled={dirty || !report.data || exported.saving}>
            {exported.saving ? 'Đang xuất CSV…' : 'Xuất CSV'}
          </button>
          <button className="button button--primary" type="button" ref={pdfButton} onClick={exportPdf}
            disabled={dirty || !report.data || exported.saving}>
            Xuất PDF
          </button>
        </div>
      </div>
      {report.error && <BillingNotice error={report.error} />}
      {report.loading && <BillingNotice>Đang tải báo cáo…</BillingNotice>}
      {report.data && (
        <ReceivableReport report={report.data} emptyMessage="Không có khoản phải thu khớp bộ lọc." showApartment />
      )}
    </section>
  )
}

function PeriodReport({ periods, periodList }) {
  const [periodId, setPeriodId] = useState(periods[0].id)
  const [draft, setDraft] = useState(emptyFilters)
  const [filters, setFilters] = useState(emptyFilters)
  const period = periods.find((item) => item.id === periodId)
  if (!period) {
    return <BillingNotice onRetry={() => {
      setPeriodId(periods[0].id)
      setDraft(emptyFilters)
      setFilters(emptyFilters)
    }}>Kỳ đang xem không còn trong danh sách. Thử lại để mở kỳ mới nhất.</BillingNotice>
  }
  const path = periodReportRoute(period.id, filters)
  const dirty = periodReportRoute(period.id, draft) !== path

  function selectPeriod(event) {
    setPeriodId(Number(event.target.value))
    setDraft(emptyFilters)
    setFilters(emptyFilters)
  }

  function changeFilter(event) {
    const { name, value } = event.target
    setDraft((current) => ({ ...current, [name]: value }))
  }

  return (
    <>
      <section className="content-card" aria-labelledby="report-filters-title">
        <div className="card-header"><h2 id="report-filters-title">Bộ lọc báo cáo</h2></div>
        <form className="billing-form" onSubmit={(event) => {
          event.preventDefault()
          setFilters(draft)
        }}>
          <div className="billing-grid">
            <Field label="Kỳ thu" name="periodId">{(props) => (
              <select {...props} value={periodId} onChange={selectPeriod}>
                {periods.map((item) => <option key={item.id} value={item.id}>{item.periodCode}</option>)}
              </select>
            )}</Field>
            <Field label="Căn hộ" name="apartmentCode">{(props) => (
              <input {...props} type="search" value={draft.apartmentCode} onChange={changeFilter} />
            )}</Field>
            <Field label="Loại phí" name="feeCode">{(props) => (
              <select {...props} value={draft.feeCode} onChange={changeFilter}>
                <option value="">Tất cả loại phí</option>
                {draft.feeCode && !period.fees.some(fee => fee.code === draft.feeCode) && (
                  <option value={draft.feeCode} disabled>{draft.feeCode} (không còn trong kỳ)</option>
                )}
                {period.fees.map((fee) => <option key={fee.id} value={fee.code}>{fee.name} ({fee.code})</option>)}
              </select>
            )}</Field>
            <Field label="Trạng thái thanh toán" name="status">{(props) => (
              <select {...props} value={draft.status} onChange={changeFilter}>
                <option value="">Tất cả trạng thái</option>
                {Object.entries(paymentStatusLabels).map(([status, label]) => (
                  <option key={status} value={status}>{label}</option>
                ))}
              </select>
            )}</Field>
          </div>
          <div className="billing-actions">
            <button className="button button--primary" type="submit">Áp dụng bộ lọc</button>
            <button className="button button--secondary" type="button" onClick={() => {
              setDraft(emptyFilters)
              setFilters(emptyFilters)
            }}>Xóa bộ lọc</button>
          </div>
        </form>
      </section>
      <ReportResults key={path} periodId={period.id} filters={filters} dirty={dirty} periodList={periodList} />
    </>
  )
}

export function ReportsPage() {
  const periods = useBillingData(billingRoutes.periods, { keepPrevious: true })
  return (
    <div className="page-container billing-page">
      <div className="page-heading"><h1>Báo cáo kỳ thu</h1></div>
      <DataState resource={periods} loading="Đang tải danh sách kỳ thu…" empty="Chưa có kỳ thu để lập báo cáo.">
        {(items) => <PeriodReport periodList={periods} periods={items.toSorted((a, b) => b.periodCode.localeCompare(a.periodCode))} />}
      </DataState>
    </div>
  )
}
