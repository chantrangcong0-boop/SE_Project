import { staleDataMessage } from './staleData.js'

// QĐ-V2-07 · E-05: shown in place of the save error when the record changed after the form opened.
export function StaleDataNotice({ onReload, reloading = false, failed = false }) {
  return (
    <div className="billing-notice billing-notice--error stale-notice" role="alert">
      <span>{staleDataMessage}{failed && ' Chưa tải được dữ liệu mới, vui lòng thử lại.'}</span>
      <button className="button button--secondary" type="button" onClick={onReload} disabled={reloading}>
        {reloading ? 'Đang tải…' : 'Tải lại dữ liệu mới'}
      </button>
    </div>
  )
}
