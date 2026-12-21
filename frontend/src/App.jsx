import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import './App.css'
import './workspace.css'
import { BillingNotice } from './components/BillingFields.jsx'
import { Icon } from './components/Icon.jsx'
import { WorkspaceSearch } from './components/WorkspaceSearch.jsx'
import { apartmentDataSource, dataSourceInfo } from './data/apartmentDataSource.js'
import { ApartmentDetailPage } from './pages/ApartmentDetailPage.jsx'
import { ApartmentListPage } from './pages/ApartmentListPage.jsx'
import { BillingConfigPage } from './pages/BillingConfigPage.jsx'
import { BillingPeriodsPage } from './pages/BillingPeriodsPage.jsx'
import { DonationsPage } from './pages/DonationsPage.jsx'
import { StatisticsPage } from './pages/StatisticsPage.jsx'
import { OverviewPage } from './pages/OverviewPage.jsx'
import { ReceivablesPage } from './pages/ReceivablesPage.jsx'
import { ReportsPage } from './pages/ReportsPage.jsx'
import { LoginPage } from './pages/LoginPage.jsx'
import { AccountsPage } from './pages/AccountsPage.jsx'
import { authSession, canReadApartments, roleLabels } from './auth/authSession.js'
import { AppErrorBoundary } from './components/AppErrorBoundary.jsx'
import { ErrorState } from './components/AsyncState.jsx'
import { ChangePasswordPanel } from './components/ChangePasswordPanel.jsx'

const navigation = [
  { key: 'overview', name: 'Tổng quan', icon: 'dashboard' },
  { key: 'apartments', name: 'Căn hộ', icon: 'building' },
  { key: 'fees', name: 'Danh mục phí', icon: 'layers', Page: BillingConfigPage },
  { key: 'periods', name: 'Kỳ thu', icon: 'calendar', Page: BillingPeriodsPage },
  { key: 'receivables', name: 'Khoản phải thu', icon: 'receipt', Page: ReceivablesPage },
  { key: 'reports', name: 'Báo cáo kỳ thu', icon: 'chart', Page: ReportsPage },
  { key: 'donations', name: 'Quỹ đóng góp', icon: 'users', Page: DonationsPage },
  { key: 'statistics', name: 'Thống kê', icon: 'database', Page: StatisticsPage },
  { key: 'accounts', name: 'Tài khoản', icon: 'user', Page: AccountsPage, adminOnly: true },
]
const navigationGroups = [
  { name: 'Không gian làm việc', items: navigation.slice(0, 1) },
  { name: 'Hồ sơ', items: navigation.slice(1, 2) },
  { name: 'Thu phí', items: navigation.slice(2, 7), billing: true },
  { name: 'Báo cáo', items: navigation.slice(7, 8), billing: true },
  { name: 'Quản trị', items: navigation.filter((item) => item.adminOnly), adminOnly: true },
]

function positiveId(value) {
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

function readRoute() {
  const query = new URLSearchParams(window.location.search)
  const apartmentId = positiveId(query.get('apartmentId'))
  const requested = navigation.find((item) => item.key === query.get('view'))
  const section = requested && (!requested.Page || dataSourceInfo.mode === 'api') ? requested.key
    : apartmentId ? 'apartments' : 'overview'
  const periodId = section === 'receivables' ? positiveId(query.get('periodId')) : null
  return {
    section,
    apartmentId: section === 'apartments' ? apartmentId : null,
    periodId,
    feeTypeId: periodId ? positiveId(query.get('feeTypeId')) : null,
  }
}

function Brand({ onOpen }) {
  return (
    <a className="brand" href="?" aria-label="An Cư · Tổng quan" onClick={(event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      onOpen('overview')
    }}>
      <span className="brand-mark"><Icon name="building" size={23} /></span>
      <span><strong>An Cư</strong><small>Quản lý chung cư</small></span>
    </a>
  )
}

function Dashboard({ user, dark, toggleTheme }) {
  const [route, setRoute] = useState(readRoute)
  const [apartmentsRevision, setApartmentsRevision] = useState(0)
  const [quickSearch, setQuickSearch] = useState(null)
  const [changingPassword, setChangingPassword] = useState(false)
  const mainRef = useRef(null)
  const previous = useRef(route)
  const { section, apartmentId, periodId } = route
  const current = navigation.find((item) => item.key === section)
  const Page = current.Page
  const navItems = user ? navigation.filter(item => !item.adminOnly || user.role === 'BQL') : navigation.slice(0, 2)
  const groupName = navigationGroups.find((group) => group.items.includes(current)).name

  useEffect(() => {
    if (previous.current.section !== section || previous.current.apartmentId !== apartmentId) {
      mainRef.current?.focus({ preventScroll: true })
    }
    previous.current = route
  }, [route, section, apartmentId])

  useEffect(() => {
    const handlePopState = () => setRoute(readRoute())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  function navigate(next, id = null) {
    const url = new URL(window.location.href)
    url.searchParams.delete('apartmentId')
    url.searchParams.delete('periodId')
    url.searchParams.delete('feeTypeId')
    if (next === 'overview') url.searchParams.delete('view')
    else url.searchParams.set('view', next)
    if (next === 'apartments' && id) url.searchParams.set('apartmentId', id)
    if (next === 'receivables' && id) url.searchParams.set('periodId', id)
    if (url.href !== window.location.href) window.history.pushState({}, '', url)
    setRoute(readRoute())
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function selectReceivables(period, fee = null) {
    const url = new URL(window.location.href)
    url.searchParams.delete('periodId')
    url.searchParams.delete('feeTypeId')
    if (period) url.searchParams.set('periodId', period)
    if (period && fee) url.searchParams.set('feeTypeId', fee)
    window.history.replaceState({}, '', url)
    setRoute(readRoute())
  }

  const openApartment = (id) => navigate('apartments', id)
  function openSearchResult(id) {
    setQuickSearch(previous => ({ id, revision: (previous?.revision ?? 0) + 1 }))
    openApartment(id)
  }
  const refreshApartments = () => setApartmentsRevision((value) => value + 1)

  function apartmentCreated(apartment) {
    refreshApartments()
    // The list stays mounted behind the detail. Read the route at completion, not at submit.
    const activeRoute = readRoute()
    if (activeRoute.section !== 'apartments') return
    if (activeRoute.apartmentId === null) openApartment(apartment.id)
    else setRoute({ ...activeRoute, createdCode: apartment.code })
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Đến nội dung chính</a>
      <header className="app-header">
        <div className="header-inner">
          <div className="mobile-brand"><Brand onOpen={navigate} /></div>
          <nav className="workspace-path" aria-label="Đường dẫn">
            <span>{groupName}</span><Icon name="chevronRight" size={14} />
            <strong aria-current="page">{current.name}</strong>
          </nav>

          <div className="header-context">
            <WorkspaceSearch items={navItems} onNavigate={navigate} onOpenApartment={openSearchResult}
              dataSource={apartmentDataSource} />
            <button className="icon-button theme-switch" type="button"
              aria-label={dark ? 'Dùng giao diện sáng' : 'Dùng giao diện tối'}
              title={dark ? 'Giao diện sáng' : 'Giao diện tối'} onClick={toggleTheme}>
              <Icon name={dark ? 'sun' : 'moon'} size={19} />
            </button>
            {user ? <details className="workspace-account">
              <summary aria-label={`Tài khoản ${user.username}`}>
                <span className="workspace-avatar"><Icon name="user" size={19} /></span>
                <span className="workspace-account-label"><strong>{user.username}</strong><small>{roleLabels[user.role]}</small></span>
                <Icon name="chevronDown" size={15} />
              </summary>
              <div className="workspace-account-menu">
                <p><strong>{user.username}</strong><small>{roleLabels[user.role]}</small></p>
                <button className="button button--secondary" type="button"
                  onClick={(event) => { event.currentTarget.closest('details').open = false; setChangingPassword(true) }}>Đổi mật khẩu</button>
                <button className="button button--secondary" type="button" onClick={authSession.logout}>Đăng xuất</button>
              </div>
            </details> : <span className="source-badge">Dữ liệu mẫu</span>}
          </div>
        </div>
      </header>

      <aside className="side-navigation" aria-label="Điều hướng chính">
        <div className="sidebar-heading"><Brand onOpen={navigate} /></div>
        <nav aria-label="Quản lý chung cư">
          {navigationGroups.filter((group) => (user || !group.billing) && (!group.adminOnly || user?.role === 'BQL')).map((group) => (
            <div className="nav-group" key={group.name}>
              <p className="nav-label">{group.name}</p>
              {group.items.map((item) => (
                <button key={item.key} className={`nav-item ${section === item.key ? 'nav-item--active' : ''}`}
                  type="button" onClick={() => navigate(item.key)}
                  aria-current={section === item.key ? 'page' : undefined}>
                  <Icon name={item.icon} size={19} /><span>{item.name}</span>
                  {section === item.key && <Icon name="chevronRight" size={16} />}
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <main className="main-content" id="main-content" tabIndex={-1} ref={mainRef}>
        {changingPassword && <ChangePasswordPanel onClose={() => setChangingPassword(false)} />}
        <AppErrorBoundary key={section} page>
          {section === 'overview' && <OverviewPage dataSource={apartmentDataSource} revision={apartmentsRevision}
            billingEnabled={!!user} onNavigate={navigate} onOpenApartment={openApartment} />}
          {Page && <Page role={user.role} currentUserId={user.id} selectedPeriodId={periodId} selectedFeeId={route.feeTypeId}
            onSelectionChange={selectReceivables} />}
          {section === 'apartments' && <>
            <div hidden={apartmentId !== null}>
              <ApartmentListPage dataSource={apartmentDataSource} canManage={user?.role === 'BQL'}
                revision={apartmentsRevision} quickSearch={quickSearch} onOpenApartment={openApartment} onCreated={apartmentCreated} />
            </div>
            {route.createdCode && <BillingNotice>Đã tạo căn {route.createdCode}</BillingNotice>}
            {apartmentId !== null && <ApartmentDetailPage key={apartmentId} apartmentId={apartmentId} debtRevision={quickSearch?.revision}
              dataSource={apartmentDataSource} canManage={user?.role === 'BQL'} billingEnabled={!!user}
              onBack={() => navigate('apartments')}
              onApartmentsChanged={refreshApartments} />}
          </>}
        </AppErrorBoundary>
      </main>
    </div>
  )
}

function App() {
  const session = useSyncExternalStore(authSession.subscribe, authSession.getSnapshot)
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('an-cu-theme') === 'dark'
    } catch {
      return false
    }
  })
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try { localStorage.setItem('an-cu-theme', dark ? 'dark' : 'light') } catch { /* Theme still applies for this visit. */ }
  }, [dark])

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

  const toggleTheme = () => setDark((value) => !value)
  if (dataSourceInfo.mode === 'mock') return <Dashboard dark={dark} toggleTheme={toggleTheme} />
  if (session.status !== 'authenticated') {
    return <LoginPage session={session} onLogin={authSession.login} dark={dark} toggleTheme={toggleTheme} />
  }
  if (!canReadApartments(session.user)) {
    return <ErrorState title="Không đủ quyền truy cập" message="Tài khoản này không có quyền xem căn hộ." onBack={authSession.logout} backLabel="Đăng xuất" />
  }
  return <Dashboard user={session.user} dark={dark} toggleTheme={toggleTheme} />
}

export default App
