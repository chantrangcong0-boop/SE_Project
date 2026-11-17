import { Icon } from './Icon.jsx'
import { errorPresentation } from '../api/errorPresentation.js'

export function TableSkeleton() {
  return (
    <div className="table-skeleton" aria-label="Đang tải danh sách căn hộ" role="status">
      <span className="sr-only">Đang tải danh sách căn hộ...</span>
      {[1, 2, 3].map((item) => (
        <div className="skeleton-row" key={item} aria-hidden="true">
          <span className="skeleton-block skeleton-block--code" />
          <span className="skeleton-block skeleton-block--area" />
          <span className="skeleton-block skeleton-block--id" />
          <span className="skeleton-block skeleton-block--button" />
        </div>
      ))}
    </div>
  )
}

export function DetailSkeleton() {
  return (
    <div className="detail-skeleton" aria-label="Đang tải chi tiết căn hộ" role="status">
      <span className="sr-only">Đang tải chi tiết căn hộ...</span>
      <div className="skeleton-block skeleton-block--title" aria-hidden="true" />
      <div className="skeleton-grid" aria-hidden="true">
        <span className="skeleton-block skeleton-block--panel" />
        <span className="skeleton-block skeleton-block--panel" />
      </div>
      <div className="skeleton-block skeleton-block--content" aria-hidden="true" />
    </div>
  )
}

export function ErrorState({ title, message, error, onRetry, onBack, backLabel = 'Quay lại danh sách' }) {
  const presentation = error ? errorPresentation(error) : null
  return (
    <section className="state-card state-card--error" role="alert">
      <span className="state-icon state-icon--error">
        <Icon name="alert" size={26} />
      </span>
      <div>
        <h2>{presentation?.title || title}</h2>
        <p>{presentation?.message || message}</p>
        <div className="state-actions">
          {onRetry && presentation?.retry !== false && (
            <button className="button button--primary" type="button" onClick={onRetry}>
              <Icon name="refresh" size={17} />
              Thử lại
            </button>
          )}
          {onBack && (
            <button className="button button--secondary" type="button" onClick={onBack}>
              {backLabel}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

export function EmptyState({ title, message, actionLabel, onAction, icon = 'search', variant = 'empty' }) {
  return (
    <section className={`state-card state-card--${variant}`} aria-live="polite">
      <span className="state-icon">
        <Icon name={icon} size={27} />
      </span>
      <div>
        {variant === 'not-found' && <p className="eyebrow">Hồ sơ không tồn tại</p>}
        <h2>{title}</h2>
        <p>{message}</p>
        {onAction && (
          <button className="button button--secondary" type="button" onClick={onAction}>
            {actionLabel}
          </button>
        )}
      </div>
    </section>
  )
}
