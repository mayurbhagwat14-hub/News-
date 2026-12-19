import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import appLogo from '../assets/splash-logo.jpg'
import { adminApi, adminSession } from './adminApi'
import Icon from './icons'
import { ADMIN_MENU } from './menu'
import './AdminPortal.css'
import './AdminLayout.css'
import './adminTheme.css'

const COLLAPSE_KEY = 'news.adminSidebarCollapsed'

// Titles for pages that are not in the sidebar.
const DETAIL_TITLES = [
  [/^\/admin\/news\/[^/]+\/edit$/, 'Edit News'],
  [/^\/admin\/zones\/[^/]+\/edit$/, 'Edit Zone'],
  [/^\/admin\/zones\/[^/]+$/, 'Zone Details'],
  [/^\/admin\/users\/[^/]+$/, 'User Details'],
  [/^\/admin\/reporters\/[^/]+$/, 'Reporter Details'],
]

/** Sidebar + top bar shell around every admin page. */
function AdminLayout() {
  const { pathname } = useLocation()
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [newsroom, setNewsroom] = useState(null)
  const [error, setError] = useState('')

  const reloadNewsroom = useCallback(
    () =>
      adminApi
        .getNewsroom()
        .then((data) => {
          setNewsroom(data)
          setError('')
        })
        .catch((err) => setError(err.message)),
    []
  )

  // Refresh on every page change so the badges stay current.
  useEffect(() => {
    reloadNewsroom()
  }, [pathname, reloadNewsroom])

  const closeMenus = () => {
    setMobileOpen(false)
    setProfileOpen(false)
  }

  const toggleCollapsed = () => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? '0' : '1')
    setCollapsed(!collapsed)
  }

  const badges = {
    approvals: newsroom?.submissions.filter((s) => s.status === 'pending').length || 0,
    reporters:
      newsroom?.reporters.filter((r) => r.status === 'pending' || r.kycStatus === 'pending').length || 0,
    users: newsroom?.users?.filter((u) => u.kycStatus === 'pending').length || 0,
    withdrawals: newsroom?.withdrawalTotals?.pending.count || 0,
  }
  const pendingTotal = badges.approvals + badges.reporters + badges.users + badges.withdrawals

  const search = query.trim().toLowerCase()
  const menu = ADMIN_MENU.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.label.toLowerCase().includes(search)),
  })).filter((group) => group.items.length > 0)

  const title =
    ADMIN_MENU.flatMap((g) => g.items).find((item) => item.path === pathname)?.label ||
    DETAIL_TITLES.find(([pattern]) => pattern.test(pathname))?.[1] ||
    'Admin'

  return (
    <div className={`adm ${collapsed ? 'is-collapsed' : ''}`}>
      {mobileOpen && <div className="adm-overlay" onClick={closeMenus} />}

      <aside className={`adm-sidebar ${mobileOpen ? 'is-open' : ''}`}>
        <div className="adm-side-head">
          <Link to="/admin" className="adm-brand" onClick={closeMenus}>
            <img src={appLogo} alt="" />
            <span className="adm-brand-text">
              News
              <small>Admin Panel</small>
            </span>
          </Link>
          <button type="button" className="adm-collapse" onClick={toggleCollapsed} aria-label="Collapse sidebar">
            <Icon name={collapsed ? 'right' : 'left'} size={16} />
          </button>
        </div>

        <label className="adm-search">
          <Icon name="search" size={15} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search menu..." />
        </label>

        <nav className="adm-nav">
          {menu.length === 0 && <p className="adm-nav-empty">No menu items found</p>}
          {menu.map((group) => (
            <div key={group.section || 'top'} className="adm-nav-group">
              {group.section && <p className="adm-nav-section">{group.section}</p>}
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end
                  title={item.label}
                  className={({ isActive }) => `adm-nav-link ${isActive ? 'is-active' : ''}`}
                  onClick={closeMenus}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                  {badges[item.badge] > 0 && <b className="adm-badge">{badges[item.badge]}</b>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="adm-main">
        <header className="adm-topbar">
          <button type="button" className="adm-round adm-menu-btn" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <Icon name="menu" />
          </button>
          <h1>{title}</h1>

          <Link to="/user/home" className="adm-view-app">
            <Icon name="external" size={15} /> <span>View App</span>
          </Link>
          <Link
            to={badges.approvals ? '/admin/approvals' : badges.reporters ? '/admin/reporters' : '/admin/users'}
            className="adm-round"
            aria-label={`${pendingTotal} items waiting for approval`}
          >
            <Icon name="bell" />
            {pendingTotal > 0 && <b className="adm-badge adm-bell-badge">{pendingTotal}</b>}
          </Link>

          <div className="adm-profile">
            <button type="button" onClick={() => setProfileOpen(!profileOpen)} aria-expanded={profileOpen}>
              <span className="adm-avatar">A</span>
              <span className="adm-profile-text">
                <strong>Admin</strong>
                <small>{adminSession.email()}</small>
              </span>
            </button>
            {profileOpen && (
              <div className="adm-dropdown">
                <p>{adminSession.email()}</p>
                <button type="button" onClick={() => adminSession.clear()}>
                  <Icon name="logout" size={16} /> Logout
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="adm-content" onClick={() => setProfileOpen(false)}>
          {error && <div className="admin-banner is-error">{error}</div>}
          <Outlet context={{ newsroom, reloadNewsroom }} />
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
