import { BillingNotice } from './BillingFields.jsx'
import { money } from './billingPresentation.js'
import { paymentStatusLabels } from './payment/paymentBalance.js'

export function ReceivableReport({ report, emptyMessage, showApartment = false }) {
  const { totals, counts, rows } = report
  return (
    <>
      <dl className="billing-summary" aria-label="Tổng tiền">
        <div><dt>Phải thu</dt><dd>{money(totals.amountVndExact)}</dd></div>
        <div><dt>Đã thu</dt><dd>{money(totals.paidVndExact)}</dd></div>
        <div><dt>Còn nợ</dt><dd>{money(totals.remainingVndExact)}</dd></div>
      </dl>
      {counts && (
        <dl className="billing-summary report-counts" aria-label="Số khoản theo trạng thái">
          {Object.entries(paymentStatusLabels).map(([status, label]) => (
            <div key={status}><dt>{label}</dt><dd>{counts[status]}</dd></div>
          ))}
        </dl>
      )}
      {rows.length === 0 ? <BillingNotice>{emptyMessage}</BillingNotice> : (
        <div className="table-scroll" role="region" aria-label="Chi tiết các khoản phải thu" tabIndex={0}>
          <table className="data-table report-table">
            <thead>
              <tr>
                <th scope="col">Kỳ</th>
                {showApartment && <th scope="col">Căn hộ</th>}
                <th scope="col">Loại phí</th>
                <th scope="col">Phải thu</th>
                <th scope="col">Đã thu</th>
                <th scope="col">Còn nợ</th>
                <th scope="col">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.receivableId}>
                  <td data-label="Kỳ">{row.periodCode}</td>
                  {showApartment && <td data-label="Căn hộ">{row.apartmentCode}</td>}
                  <td data-label="Loại phí">{row.feeCode}</td>
                  <td className="billing-money" data-label="Phải thu">{money(row.receivableAmountVndExact)}</td>
                  <td className="billing-money" data-label="Đã thu">{money(row.paidVndExact)}</td>
                  <td className="billing-money" data-label="Còn nợ">{money(row.remainingVndExact)}</td>
                  <td data-label="Trạng thái">{paymentStatusLabels[row.paymentStatus]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
