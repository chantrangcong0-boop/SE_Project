import { useBillingData } from '../api/billingApi.js'
import { apartmentDebtRoute } from '../api/reportApi.js'
import { BillingNotice } from './BillingFields.jsx'
import { Icon } from './Icon.jsx'
import { ReceivableReport } from './ReceivableReport.jsx'

export function ApartmentDebt({ apartmentId }) {
  const debt = useBillingData(apartmentDebtRoute(apartmentId))
  return (
    <section className="content-card apartment-debt" aria-labelledby="apartment-debt-title">
      <div className="card-header section-heading">
        <span className="section-icon"><Icon name="receipt" size={19} /></span>
        <h2 id="apartment-debt-title">Công nợ</h2>
      </div>
      {debt.error && <BillingNotice error={debt.error} onRetry={debt.reload} />}
      {debt.loading && <BillingNotice>Đang tải công nợ…</BillingNotice>}
      {debt.data && <ReceivableReport report={debt.data} emptyMessage="Căn hộ này chưa có khoản phải thu." />}
    </section>
  )
}
