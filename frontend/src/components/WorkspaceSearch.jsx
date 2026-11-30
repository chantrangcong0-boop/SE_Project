import { useEffect, useRef, useState } from 'react'
import { normalizeApartmentCode } from '../data/normalizeApartmentCode.js'
import { Icon } from './Icon.jsx'

export function WorkspaceSearch({ items, onNavigate, onOpenApartment, dataSource }) {
  const dialog = useRef(null)
  const input = useRef(null)
  const trigger = useRef(null)
  const request = useRef(null)
  const navigated = useRef(false)
  const [query, setQuery] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const fold = (value) => value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
  const filtered = items.filter(({ name }) => fold(name).includes(fold(query.trim())))

  useEffect(() => {
    function shortcut(event) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 'k') return
      if (document.querySelector('dialog[open]') && !dialog.current?.open) return
      event.preventDefault()
      if (!dialog.current?.open) dialog.current?.showModal()
      input.current?.focus()
    }
    window.addEventListener('keydown', shortcut)
    return () => {
      window.removeEventListener('keydown', shortcut)
      request.current?.abort()
    }
  }, [])

  function close() {
    request.current?.abort()
    setLoading(false)
    setQuery('')
    setMessage('')
    if (!navigated.current) trigger.current?.focus()
    navigated.current = false
  }

  function follow(callback) {
    navigated.current = true
    dialog.current.close()
    callback()
  }

  async function searchApartment(event) {
    event.preventDefault()
    const code = normalizeApartmentCode(query)
    if (!code || loading) return
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    setMessage('')
    try {
      const apartments = await dataSource.searchApartments(code, { signal: controller.signal })
      if (controller.signal.aborted) return
      if (apartments.length) follow(() => onOpenApartment(apartments[0].id))
      else setMessage(`Không tìm thấy căn hộ mã ${code}.`)
    } catch {
      if (!controller.signal.aborted) setMessage('Không tải được hồ sơ. Hãy thử lại.')
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  function submit(event) {
    const exactPage = filtered.find(({ name }) => fold(name) === fold(query.trim()))
    if (exactPage) {
      event.preventDefault()
      follow(() => onNavigate(exactPage.key))
    } else {
      searchApartment(event)
    }
  }

  return (
    <>
      <button type="button" ref={trigger} className="workspace-search"
        onClick={() => { dialog.current.showModal(); input.current.focus() }} aria-haspopup="dialog">
        <Icon name="search" size={18} /><span>Tìm trang hoặc mã căn hộ</span><kbd>Ctrl K</kbd>
      </button>
      <dialog ref={dialog} onClose={close} className="workspace-search-dialog" aria-labelledby="workspace-search-title">
        <div className="workspace-dialog-header">
          <h2 id="workspace-search-title">Tìm nhanh</h2>
          <button type="button" className="icon-button" aria-label="Đóng tìm nhanh" onClick={() => dialog.current.close()}>
            <Icon name="x" size={19} />
          </button>
        </div>
        <form onSubmit={submit}>
          <label className="sr-only" htmlFor="workspace-search-input">Tên trang hoặc mã căn hộ</label>
          <Icon name="search" size={19} />
          <input type="search" id="workspace-search-input" ref={input} value={query} maxLength={32}
            placeholder="Ví dụ A101 hoặc Kỳ thu" onChange={(event) => {
              request.current?.abort()
              setLoading(false)
              setMessage('')
              setQuery(event.target.value)
            }} />
        </form>
        <div className="workspace-search-results">
          {filtered.map(({ key, icon, name }) => (
            <button key={key} type="button" onClick={() => follow(() => onNavigate(key))}>
              <Icon name={icon} size={18} />{name}<Icon name="arrowRight" size={15} />
            </button>
          ))}
          {query.trim() && <button type="button" disabled={loading} onClick={searchApartment}>
            <Icon name="building" size={18} />{loading ? 'Đang tìm căn hộ…' : `Tìm căn hộ ${query.trim()}`}
          </button>}
          {message && <p role="status">{message}</p>}
        </div>
      </dialog>
    </>
  )
}
