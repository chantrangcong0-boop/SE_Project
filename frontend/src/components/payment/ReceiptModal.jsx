import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { getPaymentReceipt } from '../../api/paymentReadApi.js'
import { money, vietnamTime } from '../billingPresentation.js'
import { paymentMethodLabel } from './paymentAmount.js'
import { printFreshReceipt } from './receiptPrint.js'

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
  const [printState, setPrintState] = useState(null)
  const printing = useRef(null)
  const ownPrint = useRef(false)
  const printButton = useRef(null)
  const [nativePrint, setNativePrint] = useState(false)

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

  // Closing the modal or switching receipts cancels a print that is still reading.
  useEffect(() => () => {
    printing.current?.abort()
    printing.current = null
  }, [request])

  // A print started by the browser would put the receipt as loaded earlier on paper, void stamp or not.
  useEffect(() => {
    if (!open || !paymentId) return

    function shortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'p') {
        event.preventDefault()
        printButton.current?.click()
      }
    }
    // The browser menu cannot wait for a read, so it gets a hint instead of the receipt.
    function beforePrint() {
      if (!ownPrint.current) flushSync(() => setNativePrint(true))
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
      setNativePrint(false)
    }
  }, [open, paymentId])

  async function print() {
    if (printing.current) return
    const controller = new AbortController()
    printing.current = controller
    setPrintState({ request, pending: true })
    try {
      await printFreshReceipt({
        paymentId: request.paymentId,
        load: request.loadReceipt,
        signal: controller.signal,
        show: data => flushSync(() => {
          setResult({ request, data, error: null })
          setPrintState(null)
        }),
        print: () => {
          ownPrint.current = true
          try {
            window.print()
          } finally {
            ownPrint.current = false
          }
        },
      })
    } catch (error) {
      if (!controller.signal.aborted) setPrintState({ request, error })
    } finally {
      if (printing.current === controller) printing.current = null
    }
  }

  const current = result?.request === request
  const printCheck = printState?.request === request ? printState : null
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

      {nativePrint && <p>Hãy dùng nút In phiếu thu để in trạng thái mới nhất.</p>}

      {!nativePrint && receipt?.voided && (
        <div className="billing-voided-stamp">
          <strong>ĐÃ HỦY</strong>
          <span>Tài khoản #{receipt.voidedBy} hủy lúc {vietnamTime(receipt.voidedAt)} (giờ Việt Nam).</span>
          <span>Lý do: {receipt.voidReason}</span>
          <small>Các số bên dưới là số tại thời điểm thu.</small>
        </div>
      )}

      {!nativePrint && receipt && (
        <dl className="billing-detail">
          <dt>Mã biên nhận</dt>
          <dd>{receipt.receiptCode}</dd>

          <dt>Căn hộ</dt>
          <dd className="billing-code">{receipt.apartmentCode}</dd>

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

      {printCheck?.error && (
        <p role="alert">
          {printCheck.error.status === 401
            ? 'Phiên đã hết hạn. Vui lòng đăng nhập lại.'
            : 'Chưa in: không kiểm lại được trạng thái mới nhất của biên nhận. Vui lòng thử lại.'}
        </p>
      )}

      <div className="billing-actions receipt-actions">
        {receipt && (
          <button type="button" ref={printButton} className="button button--primary" disabled={printCheck?.pending}
            onClick={print}>
            {printCheck?.pending ? 'Đang kiểm tra…' : 'In phiếu thu'}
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
