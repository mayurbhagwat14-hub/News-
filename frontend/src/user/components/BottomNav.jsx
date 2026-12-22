import { useLocation, useNavigate } from 'react-router-dom'

const TABS = [
  { id: 'home', label: 'Home', path: '/user/home', icon: 'home', activeIcon: 'home' },
  { id: 'shorts', label: 'Shorts', path: '/user/shorts', icon: 'play-alt', activeIcon: 'play-alt' },
  { id: 'for-you', label: 'For You', path: '/user/for-you', icon: 'star', activeIcon: 'star' },
  { id: 'profile', label: 'Profile', path: '/user/profile', icon: 'user', activeIcon: 'user' },
]

function BottomNav() {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <nav className="bottom-nav" aria-label="Primary Navigation">
      {TABS.map((tab) => {
        const active = location.pathname === tab.path
        return (
          <button
            key={tab.id}
            type="button"
            className={`bottom-nav-item ${active ? 'is-active' : ''}`}
            onClick={() => navigate(tab.path)}
          >
            <span className="bottom-nav-icon" aria-hidden="true">
              <i className={`fi ${active ? `fi-sr-${tab.activeIcon}` : `fi-rr-${tab.icon}`}`} style={{ fontSize: 19, lineHeight: 1 }} />
            </span>
            <span className="bottom-nav-label">{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

export default BottomNav
