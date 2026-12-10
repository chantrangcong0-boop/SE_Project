import { useEffect, useMemo, useState } from 'react'
import { getPaymentHistory } from '../../api/paymentReadApi.js'
import { money, utcTime } from '../billingPresentation.js'

export function PaymentHistoryPanel({
  receivableId,
  refreshKey = 0,
  onSelectPayment,
  loadHistory = getPaymentHistory,
}) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)

  const request = useMemo(
    () => ({ receivableId, refreshKey, revision, loadHistory }),
    [receivableId, refreshKey, revision, loadHistory]
  )

  useEffect(() => {
    if (!request.receivableId) return

    const controller = new AbortController()

    Promise.resolve()
      .then(() => request.loadHistory(request.receivableId, {
        signal: controller.signal,
      }))
      .then(
        data => {
          if (!controller.signal.aborted) {
            setResult({ request, data, error: null })
          }
        },
        error => {
          if (!controller.signal.aborted) {
            setResult({ request, data: null, error })
          }
        }
      )

    return () => controller.abort()
  }, [request])

  const current = result?.request === request
  const loading = !!receivableId && !current
  const error = current ? result.error : null
  const rows = current ? result.data : null

  if (!receivableId) {
    return <p>Chọn khoản phải thu để xem lịch sử.</p>
  }

  return (
    <section aria-label="Lịch sử thanh toán">
      <h3>Lịch sử thanh toán</h3>

      <div className="billing-actions">
        <button
          type="button"
          className="button button--secondary"
          disabled={loading}
          onClick={() => setRevision(value => value + 1)}
        >
          Tải lại
        </button>
      </div>

      {loading && <p role="status">Đang tải lịch sử...</p>}

      {error && (
        <p role="alert">
          {error.status === 401
            ? 'Phiên đã hết hạn. Vui lòng đăng nhập lại.'
            : error.status === 403
              ? 'Không có quyền xem lịch sử.'
              : 'Không tải được lịch sử thanh toán. Vui lòng thử lại.'}
        </p>
      )}

      {!loading && !error && rows?.length === 0 && (
        <p>Khoản này chưa có giao dịch thanh toán.</p>
      )}

      {!loading && !error && rows?.length > 0 && (
        <div className="table-scroll" role="region" aria-label="Bảng lịch sử thanh toán" tabIndex={0}>
          <table className="data-table billing-table billing-table--history">
            <thead>
              <tr>
                <th scope="col">Biên nhận</th>
                <th scope="col">Số tiền</th>
                <th scope="col">Thời điểm (UTC)</th>
                <th scope="col">Người ghi</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.paymentId}>
                  <td>{row.receiptCode}</td>
                  <td>{money(row.paymentAmountVndExact)}</td>
                  <td>{utcTime(row.recordedAt)}</td>
                  <td>{row.recordedByUsername}</td>
                  <td>
                    <button
                      type="button"
                      className="button button--secondary"
                      onClick={() => onSelectPayment?.(row.paymentId)}
                    >
                      Xem biên nhận
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}