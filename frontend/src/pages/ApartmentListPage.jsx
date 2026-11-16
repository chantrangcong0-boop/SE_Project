import { useEffect, useState } from 'react'
import { ApartmentSearch } from '../components/ApartmentSearch.jsx'
import { ApartmentTable } from '../components/ApartmentTable.jsx'
import { EmptyState, ErrorState, TableSkeleton } from '../components/AsyncState.jsx'
import { Icon } from '../components/Icon.jsx'
import { normalizeApartmentCode } from '../data/normalizeApartmentCode.js'

export function ApartmentListPage({ dataSource, onOpenApartment }) {
  const [inputValue, setInputValue] = useState('')
  const [appliedQuery, setAppliedQuery] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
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
  }, [appliedQuery, dataSource, reloadKey])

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
          <p className="eyebrow">Quản lý căn hộ</p>
          <h1>Danh sách căn hộ</h1>
          <p className="page-description">
            Tra cứu thông tin cơ bản và cư dân đang liên kết với từng căn hộ.
          </p>
        </div>
        <div className="page-context" aria-label="Phạm vi chức năng">
          <Icon name="info" size={18} />
          <span>Phạm vi Sprint 1</span>
        </div>
      </div>

      <ApartmentSearch
        value={inputValue}
        onChange={setInputValue}
        onSubmit={submitSearch}
        onClear={clearSearch}
        isLoading={state.status === 'loading'}
      />

      <section className="content-card" aria-labelledby="apartment-list-title">
        <div className="card-header">
          <div>
            <h2 id="apartment-list-title">Căn hộ</h2>
            <p aria-live="polite">
              {state.status === 'loading' ? 'Đang cập nhật dữ liệu...' : resultLabel}
            </p>
          </div>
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
      </section>
    </div>
  )
}
