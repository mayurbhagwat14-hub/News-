import { NavLink } from 'react-router-dom'

const svg = (children) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)

export const NAV_TABS = [
  {
    path: '/reporter',
    label: 'Dashboard',
    title: 'Dashboard',
    icon: svg(
      <>
        <rect x="3" y="3" width="7" height="9" rx="1.5" />
        <rect x="14" y="3" width="7" height="5" rx="1.5" />
        <rect x="14" y="12" width="7" height="9" rx="1.5" />
        <rect x="3" y="16" width="7" height="5" rx="1.5" />
      </>,
    ),
  },
  {
    path: '/reporter/upload',
    label: 'Upload',
    title: 'Upload News',
    icon: svg(
      <>
        <path d="M12 15V3" />
        <polyline points="7 8 12 3 17 8" />
        <path d="M20 15v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4" />
      </>,
    ),
  },
  {
    path: '/reporter/news',
    label: 'My News',
    title: 'My News',
    icon: svg(
      <>
        <path d="M4 4h13a2 2 0 0 1 2 2v13a1 1 0 0 0 2 0V8" />
        <path d="M4 4v15a2 2 0 0 0 2 2h15" />
        <line x1="8" y1="9" x2="15" y2="9" />
        <line x1="8" y1="13" x2="15" y2="13" />
        <line x1="8" y1="17" x2="12" y2="17" />
      </>,
    ),
  },
  {
    path: '/reporter/wallet',
    label: 'Wallet',
    title: 'My Wallet',
    icon: svg(
      <>
        <path d="M20 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V5" />
        <path d="M17 13.5h.01" />
      </>,
    ),
  },
  {
    path: '/reporter/profile',
    label: 'Profile',
    title: 'My Profile',
    icon: svg(
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-3.8 3.6-6.5 8-6.5s8 2.7 8 6.5" />
      </>,
    ),
  },
]

function ReporterNav() {
  return (
    <nav className="rp-nav" aria-label="Reporter navigation">
      {NAV_TABS.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end
          className={({ isActive }) => `rp-nav-item${isActive ? ' is-active' : ''}`}
        >
          <span className="rp-nav-icon">{tab.icon}</span>
          <span className="rp-nav-label">{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export default ReporterNav
