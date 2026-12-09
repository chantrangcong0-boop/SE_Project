import { useId } from 'react'
import { errorMessage } from './billingPresentation.js'

export function Field({ label, name, error, children }) {
  const id = useId()
  const hasError = error?.field === name
  return (
    <div className="input-group billing-field">
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        name,
        'aria-invalid': hasError || undefined,
        'aria-describedby': hasError ? `${id}-error` : undefined,
      })}
      {hasError && <p className="field-error" id={`${id}-error`} role="alert">{errorMessage(error)}</p>}
    </div>
  )
}

export function BillingNotice({ error, children, onRetry }) {
  return (
    <div className={`billing-notice ${error ? 'billing-notice--error' : ''}`} role={error ? 'alert' : 'status'}>
      <span>{error ? <>{children}{children ? ' ' : ''}{errorMessage(error)}</> : children}</span>
      {onRetry && <button className="button button--secondary" type="button" onClick={onRetry}>Thử lại</button>}
    </div>
  )
}

export function DataState({ resource, loading, empty, children }) {
  if (resource.error) return <BillingNotice error={resource.error} onRetry={resource.reload} />
  if (!resource.data && resource.loading) return <BillingNotice>{loading}</BillingNotice>
  if (!resource.data?.length) return <BillingNotice>{empty}</BillingNotice>
  return children(resource.data)
}
