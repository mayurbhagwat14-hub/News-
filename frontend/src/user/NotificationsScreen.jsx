import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { newsApi } from './services/newsApi'
import { formatRelativeTime } from './utils/formatters'
import './HomeScreen.css'
import './SubScreens.css'

function NotificationsScreen() {
  const navigate = useNavigate()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadNotifications = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await newsApi.getNotifications()
      setNotifications(res.notifications || [])
    } catch (err) {
      setError(err.message || 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  const handleOpen = async (notif) => {
    if (!notif.read) {
      await newsApi.markNotificationRead(notif.id).catch(() => {})
    }
    navigate(`/user/news/${notif.articleId}`)
  }

  return (
    <div className="sub-shell">
      <header className="sub-header">
        <button type="button" className="sub-back-btn" onClick={() => navigate(-1)} aria-label="Back">
          ←
        </button>
        <h1 className="sub-title">Notifications</h1>
      </header>

      <main className="sub-content">
        {loading && <div className="skeleton-box" style={{ height: 80 }} />}
        {!loading && error && (
          <div className="home-state-card">
            <p className="home-state-title">Could not load notifications</p>
            <p className="home-state-desc">{error}</p>
            <button type="button" className="retry-btn" onClick={loadNotifications}>
              Retry
            </button>
          </div>
        )}
        {!loading && !error && notifications.length === 0 && (
          <div className="home-state-card">
            <p className="home-state-title">All caught up</p>
          </div>
        )}
        {!loading && !error && notifications.length > 0 && (
          <div className="list-stack">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                className={`notif-card ${notif.read ? '' : 'is-unread'}`}
                onClick={() => handleOpen(notif)}
              >
                <p className="notif-card-title">{notif.title}</p>
                <span className="notif-card-time">{formatRelativeTime(notif.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default NotificationsScreen
