import { useEffect, useState } from 'react'
import { billingRoutes, useBillingData } from '../api/billingApi.js'
import { ApartmentTable } from '../components/ApartmentTable.jsx'
import { BillingNotice } from '../components/BillingFields.jsx'
import { money } from '../components/billingPresentation.js'
import { Icon } from '../components/Icon.jsx'

function Metric({ icon, label, value, context, accent }) {
  return (
    <div className={`overview-metric overview-metric--${accent}`}>
      <div className="overview-metric-label"><span className="overview-icon"><Icon name={icon} size={19} /></span>{label}</div>
      <strong>{value}</strong>
      <span>{context}</span>
    </div>
  )
}

function PeriodProgress({ periods, selected, onSelect }) {
  if (!periods.length) return <p className="overview-empty">Chưa có kỳ thu để theo dõi.</p>
  return (
    <div className="overview-progress">
      <div className="overview-legend"><span><i />Đã phát hành</span><span><i />Chưa phát hành</span></div>
      {periods.slice(0, 5).map((period) => {
        const issued = period.fees.filter((fee) => fee.issued).length
        const count = period.fees.length
        return (
          <button type="button" className="overview-progress-row" key={period.id}
            aria-pressed={period.id === selected} onClick={() => onSelect(period.id)}
            aria-label={`Kỳ ${period.periodCode}, ${issued} trên ${count} loại phí đã phát hành`}>
            <span>{period.periodCode}</span>
            <span className="overview-track" aria-hidden="true"><i style={{ width: `${count ? issued / count * 100 : 0}%` }} /></span>
            <span>{issued}/{count}</span>
          </button>
        )
      })}
    </div>
  )
}

const actions = [
  { key: 'apartments', icon: 'building', title: 'Hồ sơ căn hộ', description: 'Tra cứu căn hộ và cư dân liên kết.' },
  { key: 'fees', icon: 'layers', title: 'Danh mục phí', description: 'Kiểm tra loại phí và đơn giá hiệu lực.' },
  { key: 'periods', icon: 'calendar', title: 'Kỳ thu', description: 'Xem lịch thu và phạm vi áp dụng.' },
  { key: 'receivables', icon: 'receipt', title: 'Khoản phải thu', description: 'Xem trước, phát hành và tra cứu.' },
]

export function OverviewPage({ dataSource, revision, billingEnabled, onNavigate, onOpenApartment }) {
  const [apartments, setApartments] = useState({ rows: null, error: null })
  const [reload, setReload] = useState(0)
  const periods = useBillingData(billingEnabled ? billingRoutes.periods : null)
  const periodList = periods.data ?? []
  const [periodId, setPeriodId] = useState(null)
  const current = periodList.find((period) => period.id === periodId) ?? periodList[0]
  const charges = useBillingData(current ? `${billingRoutes.receivables}?periodId=${current.id}` : null)

  useEffect(() => {
    const request = new AbortController()
    dataSource.listApartments({ signal: request.signal }).then(
      (rows) => { if (!request.signal.aborted) setApartments({ rows, error: null }) },
      (error) => { if (!request.signal.aborted) setApartments({ rows: null, error }) },
    )
    return () => request.abort()
  }, [dataSource, reload, revision])

  const total = charges.data?.reduce((sum, row) => sum + BigInt(row.amountVndExact), 0n)
  const defaults = billingEnabled ? 'Chưa có dữ liệu' : 'Cần kết nối API'
  const periodContext = current ? `Kỳ ${current.periodCode}` : defaults

  return (
    <div className="page-container overview-page">
      <section className="overview-hero" aria-labelledby="overview-title">
        <div>
          <h1 id="overview-title">Tổng quan vận hành</h1>
          <p>Theo dõi hồ sơ căn hộ và tiến độ thu phí của chung cư An Cư.</p>
          <button className="button overview-hero-button" type="button" onClick={() =>
            onNavigate(billingEnabled ? 'receivables' : 'apartments', current?.id)}>
            {billingEnabled ? 'Mở luồng thu phí' : 'Mở hồ sơ căn hộ'}<Icon name="arrowRight" size={17} />
          </button>
        </div>
      </section>

      <section className="overview-metrics" aria-label="Chỉ số vận hành">
        <Metric icon="building" label="Căn hộ quản lý" value={apartments.rows?.length ?? '—'}
          context="Hồ sơ căn hộ" accent="blue" />
        <Metric icon="calendar" label="Kỳ thu đang mở"
          value={periods.data ? periodList.filter(({ status }) => status === 'OPEN').length : '—'}
          context={periods.data ? `${periodList.length} kỳ thu đã tạo` : defaults} accent="teal" />
        <Metric icon="receipt" label="Tổng phải thu" value={total == null ? '—' : money(total)}
          context={periodContext} accent="violet" />
        <Metric icon="checkCircle" label="Khoản đã phát hành" value={charges.data?.length ?? '—'}
          context={periodContext} accent="amber" />
      </section>

      <div className="overview-panels">
        <section className="content-card">
          <div className="card-header overview-card-header">
            <div><h2>Tiến độ phát hành</h2><p>Số loại phí đã phát hành theo các kỳ thu gần nhất.</p></div>
            {billingEnabled && <button className="button button--secondary" type="button"
              onClick={() => onNavigate('receivables', current?.id)}>Xem khoản phải thu<Icon name="arrowRight" size={15} /></button>}
          </div>
          {!billingEnabled ? <p className="overview-empty">Đăng nhập vào bản kết nối API để theo dõi kỳ thu và khoản phải thu.</p>
            : periods.error ? <BillingNotice error={periods.error} onRetry={periods.reload} />
            : periods.loading ? <BillingNotice>Đang tải kỳ thu…</BillingNotice>
            : <PeriodProgress periods={periodList} selected={current?.id} onSelect={setPeriodId} />}
          {charges.error && <BillingNotice error={charges.error} onRetry={charges.reload} />}
        </section>
        <section className="content-card">
          <div className="card-header overview-card-header"><h2>Lối tắt nghiệp vụ</h2></div>
          <div className="overview-shortcuts">
            {(billingEnabled ? actions : actions.slice(0, 1)).map((item) => (
              <button key={item.key} type="button" onClick={() => onNavigate(item.key, item.key === 'receivables' ? current?.id : undefined)}>
                <span className="overview-icon"><Icon name={item.icon} size={19} /></span>
                <span><strong>{item.title}</strong><small>{item.description}</small></span>
                <Icon name="chevronRight" size={16} />
              </button>
            ))}
          </div>
        </section>
      </div>

      <section className="content-card">
        <div className="card-header overview-card-header">
          <div><h2>Hồ sơ căn hộ</h2><p>Tra cứu thông tin hồ sơ và cư dân.</p></div>
          <button className="button button--secondary" type="button" onClick={() => onNavigate('apartments')}>
            Xem danh sách<Icon name="arrowRight" size={15} />
          </button>
        </div>
        {apartments.error ? <BillingNotice error={apartments.error} onRetry={() => setReload(reload + 1)} />
          : !apartments.rows ? <BillingNotice>Đang tải hồ sơ…</BillingNotice>
          : !apartments.rows.length ? <p className="overview-empty">Chưa có hồ sơ căn hộ.</p>
          : <ApartmentTable apartments={apartments.rows.slice(0, 5)} onOpenApartment={onOpenApartment} />}
      </section>
    </div>
  )
}
