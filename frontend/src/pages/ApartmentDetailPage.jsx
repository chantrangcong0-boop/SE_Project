import { useEffect, useRef, useState } from 'react'
import { errorPresentation } from '../api/errorPresentation.js'
import { ApartmentForm } from '../components/ApartmentForm.jsx'
import { ApartmentDebt } from '../components/ApartmentDebt.jsx'
import { DetailSkeleton, EmptyState, ErrorState } from '../components/AsyncState.jsx'
import { Icon } from '../components/Icon.jsx'
import { ResidentList } from '../components/ResidentList.jsx'
import { ResidentRecords } from '../components/ResidentRecords.jsx'
import { VehicleList } from '../components/VehicleList.jsx'
import { dataSourceInfo } from '../data/apartmentDataSource.js'

const areaFormatter = new Intl.NumberFormat('vi-VN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function ApartmentDetailPage({ apartmentId, debtRevision, dataSource, onBack, onApartmentsChanged, canManage, billingEnabled }) {
  const [reloadKey, setReloadKey] = useState(0)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const deleteRequest = useRef(null)
  const editButton = useRef(null)
  const restoreEditFocus = useRef(false)
  const [state, setState] = useState({
    status: 'loading',
    apartment: null,
    residents: [],
    error: null,
  })

  useEffect(() => () => deleteRequest.current?.abort(), [])

  useEffect(() => {
    if (!editing && restoreEditFocus.current) {
      editButton.current?.focus()
      restoreEditFocus.current = false
    }
  }, [editing])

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
        if (error.status === 404 && error.code === 'APARTMENT_NOT_FOUND') {
          setState({ status: 'not-found', apartment: null, residents: [], error: null })
          return
        }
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

  function closeEditor() {
    restoreEditFocus.current = true
    setEditing(false)
  }

  async function deleteApartment() {
    if (deleteRequest.current || !window.confirm('Bạn muốn xóa căn hộ ' + state.apartment.code + '?')) return
    const controller = new AbortController()
    deleteRequest.current = controller
    setDeleting(true)
    setDeleteError('')
    try {
      await dataSource.deleteApartment(apartmentId, { signal: controller.signal })
      if (controller.signal.aborted) return
      onApartmentsChanged()
      onBack()
    } catch (error) {
      if (!controller.signal.aborted) setDeleteError(errorPresentation(error).message)
    } finally {
      deleteRequest.current = null
      if (!controller.signal.aborted) setDeleting(false)
    }
  }

  return (
    <div className="page-container apartment-detail">
      <button className="back-button" type="button" onClick={onBack}>
        <Icon name="arrowLeft" size={18} />
        Quay lại danh sách
      </button>

      {state.status === 'loading' && <DetailSkeleton />}

      {state.status === 'error' && (
        <ErrorState
          title="Không thể tải chi tiết căn hộ"
          error={state.error}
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
          variant="not-found"
        />
      )}

      {state.status === 'success' && (
        <>
          <section className="apartment-overview" aria-labelledby="apartment-title">
            <div className="apartment-overview-top">
              <div className="apartment-identity">
                <span className="apartment-identity-icon"><Icon name="building" size={29} /></span>
                <div>
                  <p>Căn hộ</p>
                  <h1 id="apartment-title">{state.apartment.code}</h1>
                </div>
              </div>
              {canManage && !editing && (
                <div className="apartment-overview-actions">
                  <div className="apartment-actions">
                    <button ref={editButton} className="button button--secondary" type="button" disabled={deleting}
                      onClick={() => { setDeleteError(''); setEditing(true) }}>Sửa diện tích</button>
                    <button className="button button--danger" type="button" disabled={deleting || state.residents.length > 0}
                      aria-describedby={state.residents.length > 0 ? 'apartment-delete-hint' : undefined}
                      onClick={deleteApartment}>{deleting ? 'Đang xóa…' : 'Xóa căn hộ'}</button>
                  </div>
                  {state.residents.length > 0 && <p id="apartment-delete-hint">Chỉ xóa được căn chưa có cư dân, phương tiện, khoản đóng góp, lịch sử nhân khẩu và chưa thuộc kỳ thu.</p>}
                  {deleteError && <p className="field-error" role="alert">{deleteError}</p>}
                </div>
              )}
            </div>
            <dl className="apartment-facts">
              <div>
                <dt>Diện tích</dt>
                <dd>{areaFormatter.format(state.apartment.areaM2)} <span>m²</span></dd>
              </div>
              <div>
                <dt>Cư dân</dt>
                <dd>
  {state.residents.filter(
    (resident) => resident.status !== 'MOVED_OUT',
  ).length}
  {' '}<span>người</span>
</dd>
              </div>
              <div>
                <dt>Mã hồ sơ</dt>
                <dd>#{state.apartment.id}</dd>
              </div>
            </dl>
          </section>

          {canManage && editing && (
            <div className="content-card apartment-editor">
              <ApartmentForm
                apartment={state.apartment}
                onSave={(value, options) => dataSource.updateApartment(apartmentId, value, options)}
                onReload={async (signal) => {
                  const fresh = await dataSource.getApartmentById(apartmentId, { signal })
                  setState((current) => ({ ...current, apartment: fresh }))
                  return fresh
                }}
                onCancel={closeEditor}
                onSaved={(apartment) => {
                  setState((current) => ({ ...current, apartment }))
                  closeEditor()
                  onApartmentsChanged()
                }}
              />
            </div>
          )}

          <section className="content-card residents-card" aria-labelledby="residents-title">
            <ResidentList
              key={apartmentId}
              residents={state.residents}
              apartmentId={apartmentId}
              dataSource={dataSource}
              canManage={canManage}
              onChanged={retry}
              onReloadResidents={async (signal) => {
                const fresh = await dataSource.getResidentsByApartmentId(apartmentId, { signal })
                setState((current) => ({ ...current, residents: fresh }))
                return fresh
              }}
            />
          </section>
          {billingEnabled && <ApartmentDebt key={debtRevision} apartmentId={apartmentId} />}

          {dataSourceInfo.mode === 'api' && (
            <ResidentRecords apartmentId={apartmentId} residents={state.residents}
              canManage={canManage} revision={reloadKey} />
          )}

          {dataSourceInfo.mode === 'api' && (
            <VehicleList key={apartmentId} apartmentId={apartmentId} canManage={canManage} />
          )}
        </>
      )}
    </div>
  )
}
