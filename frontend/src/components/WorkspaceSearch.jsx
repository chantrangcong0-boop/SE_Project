import { useEffect, useRef, useState } from 'react'
import { apartmentCodeValidationMessage, normalizeApartmentCode } from '../data/normalizeApartmentCode.js'
import { Icon } from './Icon.jsx'

export function WorkspaceSearch({ items, onNavigate, onOpenApartment, dataSource }) {
  const dialog = useRef(null)
  const input = useRef(null)
  const trigger = useRef(null)
  const request = useRef(null)
  const navigated = useRef(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const fold = (value) => value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
  const filtered = items.filter(({ name }) => fold(name).includes(fold(query.trim())))
  const canSearchApartment = !!query.trim() && !loading
  const optionCount = filtered.length + Number(canSearchApartment)
  const optionId = (index) => `workspace-option-${index}`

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
    setActive(-1)
    setMessage('')
    if (!navigated.current) trigger.current?.focus()
    navigated.current = false
  }

  function follow(callback) {
    navigated.current = true
    dialog.current.close()
    callback()
  }

  async function searchApartment() {
    const code = normalizeApartmentCode(query)
    if (!code || loading) return
    const validationMessage = apartmentCodeValidationMessage(query)
    if (validationMessage) {
      setMessage(validationMessage)
      input.current?.focus()
      return
    }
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
    event.preventDefault()
    const item = filtered[active]
    const exactPage = filtered.find(({ name }) => fold(name) === fold(query.trim()))
    const page = item ?? (active === -1 && query.trim() ? exactPage ?? filtered[0] : null)
    if (page) follow(() => onNavigate(page.key))
    else if (canSearchApartment) searchApartment()
  }

  function handleArrow(event) {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key) || !optionCount) return
    event.preventDefault()
    const next = event.key === 'ArrowDown' ? (active + 1) % optionCount
      : active <= 0 ? optionCount - 1 : active - 1
    setActive(next)
    document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' })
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
          <input id="workspace-search-input" ref={input} value={query} enterKeyHint="search"
            role="combobox" aria-autocomplete="list" aria-expanded={!!optionCount} aria-controls="workspace-search-options"
            aria-activedescendant={active >= 0 && active < optionCount ? optionId(active) : undefined} onKeyDown={handleArrow}
            placeholder="Ví dụ A101 hoặc Kỳ thu" onChange={(event) => {
              request.current?.abort()
              setLoading(false)
              setMessage('')
              setActive(-1)
              setQuery(event.target.value)
            }} />
        </form>
        <div className="workspace-search-results" role="listbox" id="workspace-search-options" aria-label="Kết quả tìm nhanh"
          hidden={!optionCount}>
          {filtered.map(({ key, icon, name }, index) => (
            <button key={key} type="button" role="option" tabIndex={-1} id={optionId(index)} aria-selected={active === index}
              onClick={() => follow(() => onNavigate(key))}>
              <Icon name={icon} size={18} />{name}<Icon name="arrowRight" size={15} />
            </button>
          ))}
          {canSearchApartment && <button type="button" role="option" tabIndex={-1} id={optionId(filtered.length)}
            aria-selected={active === filtered.length} onClick={searchApartment}>
            <Icon name="building" size={18} />{`Tìm căn hộ ${query.trim()}`}
          </button>}
        </div>
        {(loading || message) && <p className="workspace-search-message" role="status">{loading ? 'Đang tìm căn hộ…' : message}</p>}
      </dialog>
    </>
  )
}
