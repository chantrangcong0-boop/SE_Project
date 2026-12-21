import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ApartmentForm } from '../components/ApartmentForm.jsx'
import { ApartmentSearch } from '../components/ApartmentSearch.jsx'
import { ApartmentTable } from '../components/ApartmentTable.jsx'
import { EmptyState, ErrorState, TableSkeleton } from '../components/AsyncState.jsx'
import { Icon } from '../components/Icon.jsx'
import { apartmentCodeValidationMessage, normalizeApartmentCode } from '../data/normalizeApartmentCode.js'

const byCode = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' })

export function ApartmentListPage({ dataSource, onOpenApartment, onCreated, canManage, revision, quickSearch }) {
  const [inputValue, setInputValue] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [searchError, setSearchError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [creating, setCreating] = useState(false)
  const [order, setOrder] = useState('code')
  const [state, setState] = useState({ status: 'loading', apartments: [], error: null })
  const handledSearch = useRef(null)
  const addButton = useRef(null)
  const restoreAddFocus = useRef(false)

  useEffect(() => {
    if (!creating && restoreAddFocus.current) {
      addButton.current?.focus()
      restoreAddFocus.current = false
    }
  }, [creating])

  const clearSearch = () => {
    setInputValue('')
    setAppliedQuery('')
    setSearchError('')
  }

  const revealSearchResult = useEffectEvent((apartments) => {
    if (!quickSearch || handledSearch.current === quickSearch) return
    handledSearch.current = quickSearch
    const opened = apartments.find(item => item.id === quickSearch.id)
    if (opened && !normalizeApartmentCode(opened.code).includes(appliedQuery)) clearSearch()
  })

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    dataSource.listApartments({ signal: controller.signal })
      .then((apartments) => {
        if (!active) return
        revealSearchResult(apartments)
        setState({
          status: apartments.length === 0 ? 'empty' : 'success',
          apartments,
          error: null,
        })
      })
      .catch((error) => {
        if (!active || error.name === 'AbortError') return
        setState({ status: 'error', apartments: [], error })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [dataSource, reloadKey, revision, quickSearch])

  const submitSearch = (event) => {
    event.preventDefault()
    const validationMessage = apartmentCodeValidationMessage(inputValue)
    setSearchError(validationMessage)
    if (validationMessage) return
    const normalizedQuery = normalizeApartmentCode(inputValue)
    setInputValue(normalizedQuery)
    setAppliedQuery(normalizedQuery)
  }

  const retry = () => {
    setState({ status: 'loading', apartments: [], error: null })
    setReloadKey((value) => value + 1)
  }
  const apartments = state.apartments
    .filter(({ code }) => normalizeApartmentCode(code).includes(appliedQuery))
    .sort((a, b) => {
      if (order === 'area-asc' && a.areaM2 !== b.areaM2) return a.areaM2 - b.areaM2
      if (order === 'area-desc' && a.areaM2 !== b.areaM2) return b.areaM2 - a.areaM2
      return byCode.compare(a.code, b.code)
    })
  const resultLabel = appliedQuery
    ? `${apartments.length} kết quả cho “${appliedQuery}”`
    : `${apartments.length} căn hộ trong danh sách`
  const ready = state.status === 'success' || state.status === 'empty'

  return (
    <div className="page-container">
      <div className="page-heading">
        <div>
          <h1>Quản lý căn hộ</h1>
          <p className="page-description">
            Tra cứu thông tin cơ bản và cư dân đang liên kết với từng căn hộ.
          </p>
        </div>
        <div className="page-context" aria-label="Số căn hộ trong kết quả hiện tại">
          <Icon name="building" size={22} />
          <div><strong>{ready ? apartments.length : '—'}</strong><span>{appliedQuery ? 'Kết quả tìm kiếm' : 'Căn hộ trong danh sách'}</span></div>
        </div>
      </div>

      <section className="content-card" aria-labelledby="apartment-list-title" aria-busy={state.status === 'loading'}>
        <div className="card-header apartment-list-header">
          <div className="section-heading"><span className="section-icon"><Icon name="building" size={20} /></span><h2 id="apartment-list-title">Danh sách căn hộ</h2></div>
          {canManage && !creating && (
            <button ref={addButton} className="button button--primary" type="button" onClick={() => setCreating(true)}>Thêm căn hộ</button>
          )}
        </div>
        {canManage && creating && (
          <ApartmentForm
            onSave={dataSource.createApartment}
            onCancel={() => {
              restoreAddFocus.current = true
              setCreating(false)
            }}
            onSaved={(apartment) => {
              setCreating(false)
              onCreated(apartment)
            }}
          />
        )}
        <ApartmentSearch
          value={inputValue}
          onChange={(value) => {
            setInputValue(value)
            setSearchError('')
          }}
          onSubmit={submitSearch}
          onClear={clearSearch}
          isLoading={state.status === 'loading'}
          error={searchError}
        />

        <div className="results-toolbar">
          <p role="status">
            {state.status === 'loading' ? 'Đang tải danh sách...' : state.status === 'error' ? 'Chưa tải được dữ liệu' : resultLabel}
          </p>
          {ready && apartments.length > 0 && <label className="apartment-sort">
            Sắp xếp căn hộ
            <select value={order} onChange={(event) => setOrder(event.target.value)}>
              <option value="code">Theo mã</option>
              <option value="area-asc">Diện tích tăng dần</option>
              <option value="area-desc">Diện tích giảm dần</option>
            </select>
          </label>}
        </div>

        {state.status === 'loading' && <TableSkeleton />}
        {state.status === 'error' && (
          <ErrorState
            title="Không thể tải danh sách căn hộ"
            error={state.error}
            message={state.error?.message || 'Đã xảy ra lỗi không xác định.'}
            onRetry={retry}
          />
        )}
        {ready && !apartments.length && (
          <EmptyState
            title={appliedQuery ? 'Không tìm thấy căn hộ' : 'Danh sách căn hộ đang trống'}
            message={
              appliedQuery
                ? `Không có mã căn hộ nào chứa “${appliedQuery}”.`
                : 'Chưa có dữ liệu căn hộ để hiển thị.'
            }
            actionLabel={appliedQuery ? 'Xem toàn bộ danh sách' : undefined}
            onAction={appliedQuery ? clearSearch : undefined}
          />
        )}
        {ready && !!apartments.length && (
          <ApartmentTable apartments={apartments} onOpenApartment={onOpenApartment} />
        )}
      </section>
    </div>
  )
}
