import { useEffect, useMemo, useState } from 'react'
import { groups, statisticsApi } from '../api/statisticsApi.js'
import { BillingNotice } from '../components/BillingFields.jsx'
import { dateLabel, money } from '../components/billingPresentation.js'

const number = new Intl.NumberFormat('vi-VN')

function BarList({ title, rows, maximum }) {
  const max = maximum ?? rows.reduce((largest, { value }) => value > largest ? value : largest, 1n)
  return (
    <figure className="stat-chart">
      <figcaption>{title}</figcaption>
      <ul className="stat-bars" role="list">
        {rows.map(({ key, label, value, display }) => {
          const width = value >= max ? 100 : Number(value * 10000n / max) / 100
          return (
            <li key={key}>
              <span className="stat-bar-label">{label}</span>
              <span className="stat-bar-value">{display ?? number.format(value)}</span>
              <span className="stat-bar-track" aria-hidden="true">
                <span className="stat-bar-fill" style={{ width: `${width}%` }} />
              </span>
            </li>
          )
        })}
      </ul>
    </figure>
  )
}

const rowsOf = (values, labels) => Object.entries(labels).map(([key, label]) => ({
  key, label, value: BigInt(values[key]),
}))

function collectionRow(row) {
  const due = BigInt(row.dueVndExact)
  const value = due === 0n ? 0n : BigInt(row.paidVndExact) * 1000n / due
  return {
    key: row.periodId,
    label: row.periodCode,
    value,
    display: `${number.format(Number(value) / 10)}% · ${money(row.paidVndExact)} / ${money(row.dueVndExact)}`,
  }
}

export function StatisticsPage({ api = statisticsApi }) {
  const [revision, setRevision] = useState(0)
  const request = useMemo(() => ({ api, revision }), [api, revision])
  const [result, setResult] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    request.api.overview(controller.signal).then((data) => {
      if (!controller.signal.aborted) setResult({ request, data })
    }, (error) => {
      if (!controller.signal.aborted) setResult({ request, error })
    })
    return () => controller.abort()
  }, [request])

  const current = result?.request === request ? result : null
  const data = current?.data
  const reload = () => setRevision((value) => value + 1)
  return (
    <div className="page-container billing-page">
      <header className="page-heading"><div><h1>Thống kê</h1>
        <p className="page-description">{data ? `Số liệu tính đến ngày ${dateLabel(data.asOf)}.` : 'Số liệu tổng hợp toàn chung cư.'}</p>
      </div>
        <button className="button button--secondary" type="button" disabled={!current} onClick={reload}>Tải lại</button>
      </header>
      {current?.error ? <BillingNotice error={current.error} onRetry={reload} />
        : !data ? <BillingNotice>Đang tải…</BillingNotice>
        : <>
          <section className="content-card">
            <dl className="billing-summary">
              <div><dt>Căn hộ</dt><dd>{number.format(data.apartmentCount)}</dd></div>
              <div><dt>Căn đang có người ở</dt><dd>{number.format(data.occupiedApartmentCount)}</dd></div>
              <div><dt>Nhân khẩu đang ở</dt><dd>{number.format(data.residentCount)}</dd></div>
            </dl>
          </section>
          <section className="content-card stat-grid" aria-label="Nhân khẩu và phương tiện">
            <BarList title="Nhân khẩu theo giới tính" rows={rowsOf(data.residentsByGender, groups.residentsByGender)} />
            <BarList title="Nhân khẩu theo nhóm tuổi" rows={rowsOf(data.residentsByAge, groups.residentsByAge)} />
            <BarList title="Tạm trú, tạm vắng đang hiệu lực" rows={rowsOf(data.activeRegistrations, groups.activeRegistrations)} />
            <BarList title="Phương tiện đang gửi" rows={rowsOf(data.activeVehicles, groups.activeVehicles)} />
          </section>
          <section className="content-card stat-grid" aria-label="Thu phí và đóng góp">
            {data.collection.length
              ? <BarList title="Tỷ lệ đã thu theo kỳ (%)" maximum={1000n} rows={data.collection.map(collectionRow)} />
              : <p>Chưa có kỳ thu.</p>}
            {data.donations.length ? <BarList title="Tổng đóng góp theo đợt" rows={data.donations.map((row) => ({
              key: row.campaignId, label: row.code, value: BigInt(row.totalVndExact),
              display: `${money(row.totalVndExact)} · ${number.format(row.donationCount)} khoản`,
            }))} /> : <p>Chưa có đợt đóng góp.</p>}
          </section>
        </>}
    </div>
  )
}
