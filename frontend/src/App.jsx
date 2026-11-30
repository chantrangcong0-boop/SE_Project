import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import './App.css'
import { Icon } from './components/Icon.jsx'
import { apartmentDataSource, dataSourceInfo } from './data/apartmentDataSource.js'
import { ApartmentDetailPage } from './pages/ApartmentDetailPage.jsx'
import { ApartmentListPage } from './pages/ApartmentListPage.jsx'
import { BillingConfigPage } from './pages/BillingConfigPage.jsx'
import { BillingPeriodsPage } from './pages/BillingPeriodsPage.jsx'
import { ReceivablesPage } from './pages/ReceivablesPage.jsx'
import { LoginPage } from './pages/LoginPage.jsx'
import { authSession, canReadApartments, roleLabels } from './auth/authSession.js'
import { ErrorState } from './components/AsyncState.jsx'

function readApartmentIdFromUrl() {
  const rawId = new URLSearchParams(window.location.search).get('apartmentId')
  if (!rawId) return null

  const apartmentId = Number(rawId)
  return Number.isSafeInteger(apartmentId) && apartmentId > 0 ? apartmentId : null
}

const billingPages = {
  fees: { name: 'Danh mục phí', Page: BillingConfigPage, icon: 'database' },
  periods: { name: 'Kỳ thu', Page: BillingPeriodsPage, icon: 'calendar' },
  receivables: { name: 'Khoản phải thu', Page: ReceivablesPage, icon: 'receipt' },
}

function readSection() {
  const section = new URLSearchParams(window.location.search).get('view')
  return dataSourceInfo.mode === 'api' && Object.hasOwn(billingPages, section) ? section : 'apartments'
}

function Dashboard({ user }) {
  const [selectedApartmentId, setSelectedApartmentId] = useState(readApartmentIdFromUrl)
  const [section, setSection] = useState(readSection)
  const [apartmentsRevision, setApartmentsRevision] = useState(0)
  const canManageApartments = user?.role === 'BQL'
  const BillingPage = billingPages[section]?.Page
  const mainRef = useRef(null)
  const previousId = useRef(selectedApartmentId)
  const previousSection = useRef(section)

  useEffect(() => {
    if (previousId.current !== selectedApartmentId || previousSection.current !== section) {
      mainRef.current?.focus({ preventScroll: true })
      previousId.current = selectedApartmentId
      previousSection.current = section
    }
  }, [section, selectedApartmentId])

  useEffect(() => {
    const handlePopState = () => {
      setSection(readSection())
      setSelectedApartmentId(readApartmentIdFromUrl())
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const openApartment = (apartmentId) => {
    const url = new URL(window.location.href)
    url.searchParams.set('apartmentId', String(apartmentId))
    window.history.pushState({}, '', url)
    setSelectedApartmentId(apartmentId)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const returnToList = () => {
    const url = new URL(window.location.href)
    url.searchParams.delete('apartmentId')
    url.searchParams.delete('view')
    window.history.pushState({}, '', url)
    setSection('apartments')
    setSelectedApartmentId(null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const openSection = (next) => {
    const url = new URL(window.location.href)
    url.searchParams.delete('apartmentId')
    url.searchParams.set('view', next)
    window.history.pushState({}, '', url)
    setSelectedApartmentId(null)
    setSection(next)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  const refreshApartments = () => setApartmentsRevision((value) => value + 1)

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Đến nội dung chính</a>
      <header className="app-header">
        <div className="header-inner">
          <a className="brand" href="?" aria-label="An Cư - Trang danh sách căn hộ"
            onClick={(event) => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
              event.preventDefault()
              returnToList()
            }}>
            <span className="brand-mark" aria-hidden="true">
              <Icon name="building" size={24} />
            </span>
            <span>
              <strong>AN CƯ</strong>
              <small>Không gian sống. Quản lý thông minh.</small>
            </span>
          </a>

          <div className="header-context">
            <span className="workspace-label">Không gian quản lý</span>
          <div
            className={`source-badge source-badge--${dataSourceInfo.mode}`}
            title={dataSourceInfo.description}
          >
            <Icon name="database" size={16} />
            <span>{dataSourceInfo.mode === 'mock' ? 'MOCK · Dữ liệu mẫu' : dataSourceInfo.label}</span>
          </div>
          {user && <div className="account-controls"><div><strong>{user.username}</strong><span>{roleLabels[user.role]}</span></div><button className="button button--secondary" type="button" onClick={authSession.logout}>Đăng xuất</button></div>}
          </div>
        </div>
      </header>

      <div className="workspace">
        <aside className="side-navigation" aria-label="Điều hướng chính">
          <div className="sidebar-heading"><span className="sidebar-monogram">AC</span><div><strong>An Cư</strong><span>Quản lý chung cư</span></div></div>
          <p className="nav-label">Không gian làm việc</p>
          <nav aria-label="Quản lý chung cư">
          <button className={`nav-item ${section === 'apartments' ? 'nav-item--active' : ''}`} type="button"
            onClick={returnToList} aria-current={section === 'apartments' ? 'page' : undefined}>
            <Icon name="building" size={19} />
            <span>Căn hộ</span>
            <Icon name="chevronRight" size={16} />
          </button>
          {user && Object.entries(billingPages).map(([id, page]) => (
            <button key={id} className={`nav-item ${section === id ? 'nav-item--active' : ''}`} type="button"
              onClick={() => openSection(id)} aria-current={section === id ? 'page' : undefined}>
              <Icon name={page.icon} size={19} /><span>{page.name}</span><Icon name="chevronRight" size={16} />
            </button>
          ))}
          </nav>
          <div className="nav-note">
            <Icon name="info" size={18} />
            <p>
              <strong>Thông tin tập trung</strong>
              <span>Tra cứu căn hộ và cư dân trong cùng một không gian.</span>
            </p>
          </div>
        </aside>

        <main className="main-content" id="main-content" tabIndex={-1} ref={mainRef}>
          {BillingPage ? <BillingPage key={section} role={user.role} /> : <>
          {selectedApartmentId === null && (
            <nav className="breadcrumbs" aria-label="Đường dẫn">
              <span>Không gian quản lý</span><Icon name="chevronRight" size={14} />
              <span aria-current="page">Căn hộ</span>
            </nav>
          )}
          <div hidden={selectedApartmentId !== null}>
            <ApartmentListPage
              dataSource={apartmentDataSource}
              canManage={canManageApartments}
              revision={apartmentsRevision}
              onOpenApartment={openApartment}
              onApartmentsChanged={refreshApartments}
            />
          </div>
          {selectedApartmentId !== null && (
            <ApartmentDetailPage
              key={selectedApartmentId}
              apartmentId={selectedApartmentId}
              dataSource={apartmentDataSource}
              canManage={canManageApartments}
              onBack={returnToList}
              onApartmentsChanged={refreshApartments}
            />
          )}
          </>}
        </main>
      </div>

      <footer className="app-footer">
        <p>An Cư <span> / </span> Quản lý chung cư</p>
      </footer>
    </div>
  )
}

function App() {
  const session = useSyncExternalStore(authSession.subscribe, authSession.getSnapshot)
  useEffect(() => {
    if (dataSourceInfo.mode !== 'api') return
    const timer = window.setInterval(authSession.checkSession, 1000)
    window.addEventListener('focus', authSession.checkSession)
    document.addEventListener('visibilitychange', authSession.checkSession)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', authSession.checkSession)
      document.removeEventListener('visibilitychange', authSession.checkSession)
    }
  }, [])

  if (dataSourceInfo.mode === 'mock') return <Dashboard />
  if (session.status !== 'authenticated') {
    return <LoginPage session={session} onLogin={authSession.login} />
  }
  if (!canReadApartments(session.user)) {
    return <ErrorState title="Không đủ quyền truy cập" message="Tài khoản này không có quyền xem căn hộ." onBack={authSession.logout} backLabel="Đăng xuất" />
  }
  return <Dashboard user={session.user} />
}

export default App
