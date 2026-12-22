import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ProfileEditModal from '../shared/ProfileEditModal'
import BottomNav from './components/BottomNav'
import { newsApi } from './services/newsApi'
import { userAuthApi, userSession } from './services/userAuth'
import './ProfileScreen.css'

const PORTAL_LINKS = [
  { path: '/user/send-news', icon: '📝', label: 'Send News', hint: 'Report news from your area (one-time KYC)' },
  { path: '/user/wallet', icon: '💰', label: 'My Wallet', hint: 'Money earned from views, withdraw to bank' },
  { path: '/reporter', icon: '🎤', label: 'Reporter Zone', hint: 'Reporter ID, send news, wallet' },
  { path: '/user/language', icon: '🌐', label: 'Language', hint: 'Change app language' },
  { path: '/user/location', icon: '📍', label: 'State & District', hint: 'Choose your area' },
  { path: '/user/videos', icon: '▶️', label: 'Video News', hint: 'Watch the latest videos' },
  { path: '/user/stories', icon: '📖', label: 'Story News', hint: 'Longer reads' },
  { path: '/user/epaper', icon: '📰', label: 'E-Paper', hint: 'Read the daily edition' },
]

function ProfileScreen() {
  const navigate = useNavigate()
  const [bookmarkCount, setBookmarkCount] = useState(0)
  const [theme, setTheme] = useState(() => localStorage.getItem('news_theme') || 'Light')
  const [categories, setCategories] = useState([])
  const [selectedCats, setSelectedCats] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('news_pref_cats') || '["news","tech-auto"]')
    } catch {
      return ['news', 'tech-auto']
    }
  })
  const [activeModal, setActiveModal] = useState(null)
  const [user, setUser] = useState(() => userSession.user())
  const [userProfile, setUserProfile] = useState(null)
  const [editingProfile, setEditingProfile] = useState(false)

  const loadProfileRequest = useCallback(() => {
    userAuthApi
      .getProfileRequest()
      .then((res) => setUserProfile(res))
      .catch(() => {})
  }, [])

  useEffect(() => {
    userAuthApi
      .me()
      .then((res) => setUser(res.user))
      .catch((err) => {
        if (err.status === 401) {
          userSession.clear()
          navigate('/user/login', { replace: true, state: { from: '/user/profile' } })
        }
      })
  }, [navigate])

  const logout = () => {
    userAuthApi.logout().catch(() => {})
    userSession.clear()
    navigate('/user/home', { replace: true })
  }

  useEffect(() => {
    newsApi
      .getBookmarks()
      .then((res) => setBookmarkCount((res.articles || []).length))
      .catch(() => {})

    newsApi
      .getCategories()
      .then((res) => setCategories(res.mainCategories || []))
      .catch(() => {})

    loadProfileRequest()
  }, [loadProfileRequest])

  const toggleTheme = () => {
    const next = theme === 'Light' ? 'Dark' : 'Light'
    setTheme(next)
    localStorage.setItem('news_theme', next)
  }

  const toggleCategoryPref = (catId) => {
    setSelectedCats((prev) => {
      const next = prev.includes(catId)
        ? prev.filter((id) => id !== catId)
        : [...prev, catId]
      localStorage.setItem('news_pref_cats', JSON.stringify(next))
      return next
    })
  }

  return (
    <div className={`profile-shell ${theme === 'Dark' ? 'is-dark' : ''}`}>
      <header className="profile-header">
        <button
          type="button"
          className="profile-back-btn"
          aria-label="Back"
          onClick={() => navigate(-1)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <h1 className="profile-title">Profile</h1>
      </header>

      <main className="profile-body">
        {user && (
          <div className="profile-user">
            <span className="profile-user-avatar" aria-hidden="true">
              {(user.name || '?').charAt(0).toUpperCase()}
            </span>
            <span className="profile-row-text">
              <strong>{user.name}</strong>
              <small>+91 {user.phone}</small>
              <small>
                {user.zoneName ? `Zone: ${user.zoneName}` : 'Zone not set'} • KYC: {KYC_LABEL[user.kycStatus] || 'Not submitted'}
              </small>
            </span>
            <button type="button" className="profile-logout-btn" onClick={logout}>
              Logout
            </button>
          </div>
        )}

        <button
          type="button"
          className="profile-row"
          disabled={userProfile?.request?.status === 'pending'}
          onClick={() => setEditingProfile(true)}
        >
          <span className="profile-row-icon">
            <i className="fi fi-rr-user-pen" style={{ fontSize: 19 }} />
          </span>
          <span className="profile-row-text">
            <strong>Edit Information &amp; KYC</strong>
            <small>
              {userProfile?.request?.status === 'pending'
                ? 'Update request pending admin approval'
                : userProfile?.request?.status === 'rejected'
                  ? `Rejected: ${userProfile.request.adminNote || 'Tap to update again'}`
                  : 'Update name, address, Aadhaar, PAN & bank'}
            </small>
          </span>
          <ChevronRight />
        </button>

        {/* Saved Articles */}
        <button
          type="button"
          className="profile-row"
          onClick={() => navigate('/user/saved')}
        >
          <span className="profile-row-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
          </span>
          <span className="profile-row-text">
            <strong>Saved Articles</strong>
            <small>
              {bookmarkCount > 0
                ? `View saved articles (${bookmarkCount})`
                : 'View saved articles'}
            </small>
          </span>
          <ChevronRight />
        </button>

        {/* News Portal */}
        <h2 className="profile-section-label">News Portal</h2>
        {PORTAL_LINKS.map((link) => (
          <button key={link.path} type="button" className="profile-row" onClick={() => navigate(link.path)}>
            <span className="profile-row-icon" aria-hidden="true">{link.icon}</span>
            <span className="profile-row-text">
              <strong>{link.label}</strong>
              <small>{link.hint}</small>
            </span>
            <ChevronRight />
          </button>
        ))}

        {/* Preferences */}
        <h2 className="profile-section-label">Preferences</h2>

        <button
          type="button"
          className="profile-row"
          onClick={() => setActiveModal('categories')}
        >
          <span className="profile-row-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" y1="21" x2="4" y2="14" />
              <line x1="4" y1="10" x2="4" y2="3" />
              <line x1="12" y1="21" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12" y2="3" />
              <line x1="20" y1="21" x2="20" y2="16" />
              <line x1="20" y1="12" x2="20" y2="3" />
              <line x1="1" y1="14" x2="7" y2="14" />
              <line x1="9" y1="8" x2="15" y2="8" />
              <line x1="17" y1="16" x2="23" y2="16" />
            </svg>
          </span>
          <span className="profile-row-text">
            <strong>Category Preferences</strong>
            <small>Customize your experience</small>
          </span>
          <ChevronRight />
        </button>

        <button type="button" className="profile-row" onClick={toggleTheme}>
          <span className="profile-row-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5" />
              <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
            </svg>
          </span>
          <span className="profile-row-text">
            <strong>Theme</strong>
            <small>{theme} mode</small>
          </span>
        </button>

        <button
          type="button"
          className="profile-row"
          onClick={() => navigate('/user/notifications')}
        >
          <span className="profile-row-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </span>
          <span className="profile-row-text">
            <strong>Notification Preferences</strong>
            <small>Manage notifications</small>
          </span>
          <ChevronRight />
        </button>

        {/* Information */}
        <h2 className="profile-section-label">Information</h2>

        <button
          type="button"
          className="profile-row"
          onClick={() => navigate('/user/about')}
        >
          <span className="profile-row-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </span>
          <span className="profile-row-text">
            <strong>About Us</strong>
          </span>
          <ChevronRight />
        </button>

        <button
          type="button"
          className="profile-row"
          onClick={() => navigate('/user/contact')}
        >
          <span className="profile-row-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              <path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 3.5" />
              <circle cx="12" cy="16.5" r=".5" fill="currentColor" />
            </svg>
          </span>
          <span className="profile-row-text">
            <strong>Contact Us</strong>
          </span>
          <ChevronRight />
        </button>

        <div className="profile-row is-static">
          <span className="profile-row-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="6" y="2" width="12" height="20" rx="2" />
              <line x1="12" y1="7" x2="12" y2="14" />
              <polyline points="9 11 12 14 15 11" />
            </svg>
          </span>
          <span className="profile-row-text">
            <strong>App Version</strong>
            <small>v2.0.0 (176)</small>
          </span>
        </div>

        {/* Legal Information */}
        <h2 className="profile-section-label">Legal Information</h2>

        <button
          type="button"
          className="profile-row"
          onClick={() => setActiveModal('privacy')}
        >
          <span className="profile-row-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <line x1="12" y1="11" x2="12" y2="15" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </span>
          <span className="profile-row-text">
            <strong>Privacy Policy</strong>
          </span>
          <ChevronRight />
        </button>

        <button
          type="button"
          className="profile-row"
          onClick={() => setActiveModal('terms')}
        >
          <span className="profile-row-icon">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="13" y2="17" />
            </svg>
          </span>
          <span className="profile-row-text">
            <strong>Terms of Service</strong>
          </span>
          <ChevronRight />
        </button>
      </main>

      {activeModal && (
        <div className="profile-modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="profile-modal" onClick={(e) => e.stopPropagation()}>
            <div className="profile-modal-head">
              <h3>
                {activeModal === 'categories' && 'Category Preferences'}
                {activeModal === 'privacy' && 'Privacy Policy'}
                {activeModal === 'terms' && 'Terms of Service'}
              </h3>
              <button type="button" onClick={() => setActiveModal(null)}>
                ✕
              </button>
            </div>

            {activeModal === 'categories' && (
              <div className="pref-cats-list">
                {categories.map((cat) => (
                  <label key={cat.id} className="pref-cat-item">
                    <span>{cat.label}</span>
                    <input
                      type="checkbox"
                      checked={selectedCats.includes(cat.id)}
                      onChange={() => toggleCategoryPref(cat.id)}
                    />
                  </label>
                ))}
              </div>
            )}

            {activeModal === 'privacy' && (
              <p className="profile-modal-copy">
                Your location and category preferences are used solely to personalize local and regional news stories.
              </p>
            )}

            {activeModal === 'terms' && (
              <p className="profile-modal-copy">
                By using News, you agree to access published stories for personal, non-commercial reading.
              </p>
            )}
          </div>
        </div>
      )}

      {editingProfile && userProfile?.profile && (
        <ProfileEditModal
          profile={userProfile.profile}
          onSubmit={async (fd) => {
            await userAuthApi.requestProfileUpdate(fd)
            loadProfileRequest()
          }}
          onClose={() => setEditingProfile(false)}
        />
      )}

      <BottomNav />
    </div>
  )
}

const KYC_LABEL = {
  not_submitted: 'Not submitted',
  pending: 'Under review',
  verified: 'Verified',
  rejected: 'Rejected',
}

function ChevronRight() {
  return (
    <span className="profile-row-chevron" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="9 18 15 12 9 6" />
      </svg>
    </span>
  )
}

export default ProfileScreen
