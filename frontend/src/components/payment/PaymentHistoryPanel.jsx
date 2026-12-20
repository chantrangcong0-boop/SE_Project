import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { getPaymentHistory } from '../../api/paymentReadApi.js'
import { BillingNotice } from '../BillingFields.jsx'
import { money, vietnamTime } from '../billingPresentation.js'
import { paymentMethodLabel } from './paymentAmount.js'
import { VoidPaymentDialog } from './VoidPaymentDialog.jsx'

export function PaymentHistoryPanel({
  receivableId,
  refreshKey = 0,
  onSelectPayment,
  canVoid = false,
  onPaymentsChanged,
  loadHistory = getPaymentHistory,
}) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  const [voiding, setVoiding] = useState(null)
  const [voidNotice, setVoidNotice] = useState(null)
  const noticeBox = useRef(null)
  useEffect(() => { if (voidNotice) noticeBox.current?.focus() }, [voidNotice])
  // The void itself raises refreshKey once; anything after that makes the message old news.
  const noticeText = voidNotice && refreshKey - voidNotice.refreshKey <= 1 ? voidNotice.text : ''

  // A void changes balances as well as this list, so the page that shows both does the reloading.
  function refresh() {
    if (onPaymentsChanged) onPaymentsChanged()
    else setRevision(value => value + 1)
  }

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

      {noticeText && <div ref={noticeBox} tabIndex={-1}><BillingNotice>{noticeText}</BillingNotice></div>}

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
                <th scope="col">Phương thức</th>
                <th scope="col">Thời điểm (giờ Việt Nam)</th>
                <th scope="col">Người ghi</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <Fragment key={row.paymentId}>
                  <tr className={row.voided ? 'billing-voided' : undefined}>
                    <td>{row.receiptCode}</td>
                    <td>{money(row.paymentAmountVndExact)}</td>
                    <td>{paymentMethodLabel(row.paymentMethod)}</td>
                    <td>{vietnamTime(row.recordedAt)}</td>
                    <td>{row.recordedByUsername}</td>
                    <td>
                      <div className="billing-row-actions">
                        <button
                          type="button"
                          className="button button--secondary"
                          onClick={() => onSelectPayment?.(row.paymentId)}
                        >
                          Xem biên nhận
                        </button>
                        {canVoid && !row.voided && <button
                          type="button"
                          className="button button--danger"
                          aria-label={`Hủy lần thu ${row.receiptCode}`}
                          onClick={() => { setVoidNotice(null); setVoiding(row) }}
                        >
                          Hủy lần thu
                        </button>}
                      </div>
                    </td>
                  </tr>
                  {row.voided && <tr className="billing-void-note">
                    <td colSpan={6}>
                      <strong>Đã hủy</strong> · tài khoản #{row.voidedBy} · {vietnamTime(row.voidedAt)} (giờ Việt Nam) · Lý do:{' '}
                      {row.voidReason}
                    </td>
                  </tr>}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {voiding && <VoidPaymentDialog
        payment={voiding}
        onClose={() => setVoiding(null)}
        onStale={refresh}
        onVoided={payment => {
          setVoidNotice({ text: `Đã hủy lần thu ${payment.receiptCode}.`, refreshKey })
          refresh()
        }}
      />}
    </section>
  )
}