import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { getPaymentReceipt } from '../../api/paymentReadApi.js'
import { money, vietnamTime } from '../billingPresentation.js'
import { paymentMethodLabel } from './paymentAmount.js'

export function ReceiptModal({
  paymentId,
  open,
  onClose,
  loadReceipt = getPaymentReceipt,
}) {
  const dialog = useRef(null)
  const titleId = useId()
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)

  const request = useMemo(
    () => ({ paymentId, open, revision, loadReceipt }),
    [paymentId, open, revision, loadReceipt]
  )

  useEffect(() => {
    const element = dialog.current
    if (open && paymentId && !element.open) {
      element.showModal()
    } else if ((!open || !paymentId) && element.open) {
      element.close()
    }
  }, [open, paymentId])

  useEffect(() => {
    if (!request.open || !request.paymentId) return

    const controller = new AbortController()

    Promise.resolve()
      .then(() => request.loadReceipt(request.paymentId, {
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
  const loading = open && !!paymentId && !current
  const error = current ? result.error : null
  const receipt = current ? result.data : null

  return (
    <dialog
      ref={dialog}
      className="billing-dialog receipt-dialog"
      aria-labelledby={titleId}
      onCancel={event => {
        event.preventDefault()
        onClose?.()
      }}
    >
      <h2 id={titleId}>Chi tiết biên nhận</h2>

      {loading && <p role="status">Đang tải biên nhận...</p>}

      {error && (
        <>
          <p role="alert">
            {error.status === 401
              ? 'Phiên đã hết hạn. Vui lòng đăng nhập lại.'
              : error.status === 404
                ? 'Không tìm thấy biên nhận.'
                : 'Không tải được biên nhận. Vui lòng thử lại.'}
          </p>
          <button
            type="button"
            className="button button--secondary"
            onClick={() => setRevision(value => value + 1)}
          >
            Tải lại
          </button>
        </>
      )}

      {receipt?.voided && (
        <div className="billing-voided-stamp">
          <strong>ĐÃ HỦY</strong>
          <span>Tài khoản #{receipt.voidedBy} hủy lúc {vietnamTime(receipt.voidedAt)} (giờ Việt Nam).</span>
          <span>Lý do: {receipt.voidReason}</span>
          <small>Các số bên dưới là số tại thời điểm thu.</small>
        </div>
      )}

      {receipt && (
        <dl className="billing-detail">
          <dt>Mã biên nhận</dt>
          <dd>{receipt.receiptCode}</dd>

          <dt>Căn hộ</dt>
          <dd>{receipt.apartmentCode}</dd>

          <dt>Kỳ thu</dt>
          <dd>{receipt.periodCode}</dd>

          <dt>Loại phí</dt>
          <dd>{receipt.feeCode}</dd>

          <dt>Số gốc</dt>
          <dd>{money(receipt.receivableAmountVndExact)}</dd>

          <dt>Tiền lần thu</dt>
          <dd>{money(receipt.paymentAmountVndExact)}</dd>

          <dt>Phương thức</dt>
          <dd>{paymentMethodLabel(receipt.paymentMethod)}</dd>

          <dt>Đã thu sau lần này</dt>
          <dd>{money(receipt.paidAfterVndExact)}</dd>

          <dt>Còn nợ sau lần này</dt>
          <dd>
            <strong>{money(receipt.remainingAfterVndExact)}</strong>
          </dd>

          <dt>Thời điểm (giờ Việt Nam)</dt>
          <dd>{vietnamTime(receipt.recordedAt)}</dd>

          <dt>Người ghi</dt>
          <dd>{receipt.recordedByUsername}</dd>

          <dt>Ghi chú</dt>
          <dd>{receipt.note || 'Không có'}</dd>
        </dl>
      )}

      <div className="billing-actions receipt-actions">
        {receipt && (
          <button type="button" className="button button--primary" onClick={() => window.print()}>
            In phiếu thu
          </button>
        )}
        <button
          type="button"
          className="button button--secondary"
          onClick={() => onClose?.()}
        >
          Đóng
        </button>
      </div>
    </dialog>
  )
}
