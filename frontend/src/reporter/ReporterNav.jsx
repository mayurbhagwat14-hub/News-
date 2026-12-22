import { NavLink } from 'react-router-dom'

export const NAV_TABS = [
  { path: '/reporter', label: 'Dashboard', title: 'Dashboard', icon: 'apps' },
  { path: '/reporter/upload', label: 'Upload', title: 'Upload News', icon: 'upload' },
  { path: '/reporter/news', label: 'My News', title: 'My News', icon: 'document' },
  { path: '/reporter/wallet', label: 'Wallet', title: 'My Wallet', icon: 'wallet' },
  { path: '/reporter/profile', label: 'Profile', title: 'My Profile', icon: 'user' },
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
          {({ isActive }) => (
            <>
              <span className="rp-nav-icon" aria-hidden="true">
                <i className={`fi ${isActive ? `fi-sr-${tab.icon}` : `fi-rr-${tab.icon}`}`} style={{ fontSize: 18, lineHeight: 1 }} />
              </span>
              <span className="rp-nav-label">{tab.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

export default ReporterNav
