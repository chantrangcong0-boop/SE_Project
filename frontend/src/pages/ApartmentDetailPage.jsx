import { useEffect, useState } from 'react'
import { DetailSkeleton, EmptyState, ErrorState } from '../components/AsyncState.jsx'
import { Icon } from '../components/Icon.jsx'
import { ResidentList } from '../components/ResidentList.jsx'

const areaFormatter = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function ApartmentDetailPage({ apartmentId, dataSource, onBack }) {
  const [reloadKey, setReloadKey] = useState(0)
  const [state, setState] = useState({
    status: 'loading',
    apartment: null,
    residents: [],
    error: null,
  })

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    async function loadDetail() {
      try {
        const apartment = await dataSource.getApartmentById(apartmentId, {
          signal: controller.signal,
        })
        if (!active) return

        if (!apartment) {
          setState({ status: 'not-found', apartment: null, residents: [], error: null })
          return
        }

        const residents = await dataSource.getResidentsByApartmentId(apartmentId, {
          signal: controller.signal,
        })
        if (!active) return
        setState({ status: 'success', apartment, residents, error: null })
      } catch (error) {
        if (!active || error.name === 'AbortError') return
        setState({ status: 'error', apartment: null, residents: [], error })
      }
    }

    loadDetail()

    return () => {
      active = false
      controller.abort()
    }
  }, [apartmentId, dataSource, reloadKey])

  const retry = () => {
    setState({ status: 'loading', apartment: null, residents: [], error: null })
    setReloadKey((value) => value + 1)
  }

  return (
    <div className="page-container">
      <button className="back-button" type="button" onClick={onBack}>
        <Icon name="arrowLeft" size={18} />
        Quay lại danh sách
      </button>

      {state.status === 'loading' && <DetailSkeleton />}

      {state.status === 'error' && (
        <ErrorState
          title="Không thể tải chi tiết căn hộ"
          message={state.error?.message || 'Đã xảy ra lỗi không xác định.'}
          onRetry={retry}
          onBack={onBack}
        />
      )}

      {state.status === 'not-found' && (
        <EmptyState
          title="Không tìm thấy căn hộ"
          message={`Không tồn tại căn hộ với mã hồ sơ #${apartmentId}.`}
          actionLabel="Quay lại danh sách"
          onAction={onBack}
          icon="building"
        />
      )}

      {state.status === 'success' && (
        <>
          <div className="detail-heading">
            <div className="detail-title-mark" aria-hidden="true">
              <Icon name="building" size={27} />
            </div>
            <div>
              <p className="eyebrow">Chi tiết căn hộ</p>
              <h1>{state.apartment.code}</h1>
              <p className="page-description">Thông tin căn hộ và cư dân liên quan.</p>
            </div>
          </div>

          <section className="detail-summary" aria-label="Thông tin căn hộ">
            <article>
              <span>Mã căn hộ</span>
              <strong>{state.apartment.code}</strong>
            </article>
            <article>
              <span>Diện tích</span>
              <strong>{areaFormatter.format(state.apartment.areaM2)} m²</strong>
            </article>
            <article>
              <span>Mã hồ sơ</span>
              <strong>#{state.apartment.id}</strong>
            </article>
          </section>

          <section className="content-card residents-card" aria-labelledby="residents-title">
            <div className="card-header">
              <div>
                <h2 id="residents-title">Danh sách cư dân</h2>
                <p>
                  {state.residents.length > 0
                    ? `${state.residents.length} cư dân đang liên kết với căn hộ`
                    : 'Chưa có dữ liệu cư dân liên kết'}
                </p>
              </div>
              <span className="resident-count" aria-hidden="true">
                <Icon name="users" size={17} />
                {state.residents.length}
              </span>
            </div>
            <ResidentList residents={state.residents} />
          </section>
        </>
      )}
    </div>
  )
}
