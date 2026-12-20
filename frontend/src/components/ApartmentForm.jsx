import { useEffect, useId, useRef, useState } from 'react'
import { errorPresentation } from '../api/errorPresentation.js'
import { normalizeApartmentCode } from '../data/normalizeApartmentCode.js'
import { StaleDataNotice } from './StaleDataNotice.jsx'
import { isStaleData, useStaleReload } from './staleData.js'

const areaLabel = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })

export function ApartmentForm({ apartment, onSave, onSaved, onCancel, onReload }) {
  const formId = useId()
  const request = useRef(null)
  const firstField = useRef(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  // QĐ-V2-07: the version read when the form opened; it changes only when the user reloads after STALE_DATA.
  const [version, setVersion] = useState(apartment?.version)
  const [stale, setStale] = useState(false)
  const [reloadedNote, setReloadedNote] = useState('')
  const staleReload = useStaleReload((signal) => onReload(signal), (fresh) => {
    setVersion(fresh.version)
    setStale(false)
    setReloadedNote(`Đã tải dữ liệu mới: diện tích hiện tại là ${areaLabel.format(fresh.areaM2)} m². Kiểm tra lại số bạn nhập rồi lưu.`)
  })

  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => { firstField.current?.focus() }, [])

  async function submit(event) {
    event.preventDefault()
    if (request.current) return
    const fields = new FormData(event.currentTarget)
    const value = { areaM2: Number(fields.get('areaM2')) }
    if (apartment) value.version = version
    if (!apartment) {
      value.code = normalizeApartmentCode(fields.get('code'))
      if (!value.code) {
        setError('Vui lòng nhập mã căn hộ.')
        event.currentTarget.elements.code.focus()
        return
      }
    }
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setError('')
    setStale(false)
    setReloadedNote('')
    try {
      const saved = await onSave(value, { signal: controller.signal })
      if (!controller.signal.aborted) onSaved(saved)
    } catch (failure) {
      if (controller.signal.aborted) return
      if (isStaleData(failure) && onReload) setStale(true)
      else setError(errorPresentation(failure).message)
    } finally {
      request.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }

  return (
    <form className="apartment-form" onSubmit={submit} aria-labelledby={formId} aria-busy={pending}>
      <h3 id={formId}>{apartment ? 'Sửa diện tích' : 'Thông tin căn hộ mới'}</h3>
      {error && <p className="field-error" role="alert">{error}</p>}
      {stale && <StaleDataNotice onReload={staleReload.reload} reloading={staleReload.reloading} failed={staleReload.failed} />}
      {reloadedNote && <p className="billing-notice stale-notice" role="status">{reloadedNote}</p>}
      {!apartment && (
        <div className="input-group">
          <label htmlFor={formId + '-code'}>Mã căn hộ</label>
          <input ref={firstField} id={formId + '-code'} name="code" maxLength={32} required disabled={pending} />
        </div>
      )}
      <div className="input-group">
        <label htmlFor={formId + '-area'}>Diện tích (m²)</label>
        <input ref={apartment ? firstField : undefined} id={formId + '-area'} name="areaM2" type="number" min="0.01" max="999999.99" step="0.01"
          defaultValue={apartment?.areaM2} required disabled={pending} />
      </div>
      <div className="apartment-actions">
        <button className="button button--primary" type="submit" disabled={pending || stale}>
          {pending ? 'Đang lưu…' : 'Lưu căn hộ'}
        </button>
        <button className="button button--secondary" type="button" onClick={onCancel} disabled={pending}>Hủy</button>
      </div>
    </form>
  )
}
