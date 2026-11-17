import { useEffect, useState } from 'react'
import { ApartmentForm } from '../components/ApartmentForm.jsx'
import { ApartmentSearch } from '../components/ApartmentSearch.jsx'
import { ApartmentTable } from '../components/ApartmentTable.jsx'
import { EmptyState, ErrorState, TableSkeleton } from '../components/AsyncState.jsx'
import { Icon } from '../components/Icon.jsx'
import { normalizeApartmentCode } from '../data/normalizeApartmentCode.js'

export function ApartmentListPage({ dataSource, onOpenApartment, onApartmentsChanged, canManage, revision }) {
  const [inputValue, setInputValue] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [creating, setCreating] = useState(false)
  const [state, setState] = useState({ status: 'loading', apartments: [], error: null })

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    const request = appliedQuery
      ? dataSource.searchApartments(appliedQuery, { signal: controller.signal })
      : dataSource.listApartments({ signal: controller.signal })

    request
      .then((apartments) => {
        if (!active) return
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
  }, [appliedQuery, dataSource, reloadKey, revision])

  const submitSearch = (event) => {
    event.preventDefault()
    const normalizedQuery = normalizeApartmentCode(inputValue)
    setState({ status: 'loading', apartments: [], error: null })
    setInputValue(normalizedQuery)
    setAppliedQuery(normalizedQuery)
    setReloadKey((value) => value + 1)
  }

  const clearSearch = () => {
    setState({ status: 'loading', apartments: [], error: null })
    setInputValue('')
    setAppliedQuery('')
    setReloadKey((value) => value + 1)
  }

  const retry = () => {
    setState({ status: 'loading', apartments: [], error: null })
    setReloadKey((value) => value + 1)
  }
  const resultLabel = appliedQuery
    ? `${state.apartments.length} kết quả cho “${appliedQuery}”`
    : `${state.apartments.length} căn hộ trong danh sách`

  return (
    <div className="page-container">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Căn hộ & cư dân</p>
          <h1>Quản lý căn hộ</h1>
          <p className="page-description">
            Tra cứu thông tin cơ bản và cư dân đang liên kết với từng căn hộ.
          </p>
        </div>
        <div className="page-context" aria-label="Số căn hộ trong kết quả hiện tại">
          <Icon name="building" size={22} />
          <div><strong>{state.status === 'success' || state.status === 'empty' ? state.apartments.length : '—'}</strong><span>{appliedQuery ? 'Kết quả tìm kiếm' : 'Căn hộ trong danh sách'}</span></div>
        </div>
      </div>

      <section className="content-card" aria-labelledby="apartment-list-title" aria-busy={state.status === 'loading'}>
        <div className="card-header apartment-list-header">
          <div className="section-heading"><span className="section-icon"><Icon name="building" size={20} /></span><div><h2 id="apartment-list-title">Danh sách căn hộ</h2><p>Tra cứu hồ sơ và mở chi tiết để xem cư dân.</p></div></div>
          {canManage && !creating && (
            <button className="button button--primary" type="button" onClick={() => setCreating(true)}>Thêm căn hộ</button>
          )}
        </div>
        {canManage && creating && (
          <ApartmentForm
            onSave={dataSource.createApartment}
            onCancel={() => setCreating(false)}
            onSaved={(apartment) => {
              setCreating(false)
              onApartmentsChanged()
              onOpenApartment(apartment.id)
            }}
          />
        )}
        <ApartmentSearch
        value={inputValue}
        onChange={setInputValue}
        onSubmit={submitSearch}
        onClear={clearSearch}
        isLoading={state.status === 'loading'}
      />

        <div className="results-toolbar">
            <p role="status">
              {state.status === 'loading' ? 'Đang tải danh sách...' : state.status === 'error' ? 'Chưa tải được dữ liệu' : resultLabel}
            </p>
          {appliedQuery && (
            <span className="filter-chip">
              <Icon name="search" size={14} />
              {appliedQuery}
            </span>
          )}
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
        {state.status === 'empty' && (
          <EmptyState
            title={appliedQuery ? 'Không tìm thấy căn hộ' : 'Danh sách căn hộ đang trống'}
            message={
              appliedQuery
                ? `Không có căn hộ mang mã “${appliedQuery}”. Hãy kiểm tra lại mã đã nhập.`
                : 'Chưa có dữ liệu căn hộ để hiển thị.'
            }
            actionLabel={appliedQuery ? 'Xem toàn bộ danh sách' : undefined}
            onAction={appliedQuery ? clearSearch : undefined}
          />
        )}
        {state.status === 'success' && (
          <ApartmentTable apartments={state.apartments} onOpenApartment={onOpenApartment} />
        )}
        {state.status === 'success' && <div className="table-footer"><Icon name="info" size={15} /><span>Chọn “Xem chi tiết” để tra cứu thông tin căn hộ và cư dân liên quan.</span></div>}
      </section>
    </div>
  )
}
