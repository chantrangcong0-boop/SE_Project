import { useEffect, useRef, useState } from 'react'

// QĐ-V2-07 · E-05: someone else saved the record after this form opened. The form keeps what the user typed;
// "Tải lại dữ liệu mới" fetches the current record so the next save carries its new version.
export const staleDataMessage = 'Dữ liệu đã được người khác thay đổi. Vui lòng tải lại trước khi lưu.'
export const isStaleData = (error) => error?.code === 'STALE_DATA'

export function useStaleReload(load, onLoaded) {
  const request = useRef(null)
  const [reloading, setReloading] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => () => request.current?.abort(), [])
  async function reload() {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setReloading(true)
    setFailed(false)
    try {
      const fresh = await load(controller.signal)
      if (!controller.signal.aborted) onLoaded(fresh)
    } catch {
      if (!controller.signal.aborted) setFailed(true)
    } finally {
      request.current = null
      if (!controller.signal.aborted) setReloading(false)
    }
  }
  return { reload, reloading, failed }
}
