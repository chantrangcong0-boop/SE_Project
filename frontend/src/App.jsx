import { useEffect, useState } from 'react'
import './App.css'
import { Icon } from './components/Icon.jsx'
import { apartmentDataSource, dataSourceInfo } from './data/apartmentDataSource.js'
import { ApartmentDetailPage } from './pages/ApartmentDetailPage.jsx'
import { ApartmentListPage } from './pages/ApartmentListPage.jsx'

function readApartmentIdFromUrl() {
  const rawId = new URLSearchParams(window.location.search).get('apartmentId')
  if (!rawId) return null

  const apartmentId = Number(rawId)
  return Number.isSafeInteger(apartmentId) && apartmentId > 0 ? apartmentId : null
}

function App() {
  const [selectedApartmentId, setSelectedApartmentId] = useState(readApartmentIdFromUrl)

  useEffect(() => {
    const handlePopState = () => setSelectedApartmentId(readApartmentIdFromUrl())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const openApartment = (apartmentId) => {
    const url = new URL(window.location.href)
    url.searchParams.set('apartmentId', String(apartmentId))
    window.history.pushState({}, '', url)
    setSelectedApartmentId(apartmentId)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const returnToList = () => {
    const url = new URL(window.location.href)
    url.searchParams.delete('apartmentId')
    window.history.pushState({}, '', url)
    setSelectedApartmentId(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <a className="brand" href="/" aria-label="An Cư - Trang danh sách căn hộ">
            <span className="brand-mark" aria-hidden="true">
              <Icon name="building" size={24} />
            </span>
            <span>
              <strong>AN CƯ</strong>
              <small>Quản lý chung cư</small>
            </span>
          </a>

          <div
            className={`source-badge source-badge--${dataSourceInfo.mode}`}
            title={dataSourceInfo.description}
          >
            <Icon name="database" size={16} />
            <span>{dataSourceInfo.label}</span>
          </div>
        </div>
      </header>

      <div className="workspace">
        <aside className="side-navigation" aria-label="Điều hướng chính">
          <p className="nav-label">Quản lý</p>
          <button className="nav-item nav-item--active" type="button">
            <Icon name="building" size={19} />
            <span>Căn hộ</span>
          </button>
          <div className="nav-note">
            <Icon name="info" size={18} />
            <p>
              <strong>Sprint 1 · T8</strong>
              <span>Danh sách và cư dân</span>
            </p>
          </div>
        </aside>

        <main className="main-content">
          {selectedApartmentId === null ? (
            <ApartmentListPage dataSource={apartmentDataSource} onOpenApartment={openApartment} />
          ) : (
            <ApartmentDetailPage
              key={selectedApartmentId}
              apartmentId={selectedApartmentId}
              dataSource={apartmentDataSource}
              onBack={returnToList}
            />
          )}
        </main>
      </div>

      <footer className="app-footer">
        <p>Thiết kế giao diện tạm thời · Cần đối chiếu wireframe T4 khi được bàn giao.</p>
        <p>T8 Frontend · Hệ thống quản lý chung cư An Cư</p>
      </footer>
    </div>
  )
}

export default App
