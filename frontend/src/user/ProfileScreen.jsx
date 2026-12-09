import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import NewsImage from './components/NewsImage'
import { newsApi } from './services/newsApi'
import { formatRelativeTime } from './utils/formatters'
import './HomeScreen.css'
import './SubScreens.css'

function ProfileScreen() {
  const navigate = useNavigate()
  const [bookmarks, setBookmarks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    newsApi
      .getBookmarks()
      .then((res) => setBookmarks(res.articles || []))
      .catch(() => setBookmarks([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="sub-shell has-bottom-nav">
      <header className="sub-header">
        <h1 className="sub-title">Profile & Saved</h1>
      </header>

      <main className="sub-content">
        <div className="home-state-card" style={{ marginTop: 0, marginBottom: 14 }}>
          <p className="home-state-title">Saved Articles ({bookmarks.length})</p>
          <p className="home-state-desc" style={{ marginBottom: 0 }}>
            Bookmarks synced with your News backend.
          </p>
        </div>

        {loading && <div className="skeleton-box" style={{ height: 90 }} />}

        {!loading && bookmarks.length === 0 && (
          <div className="home-state-card">
            <p className="home-state-title">No bookmarks yet</p>
            <p className="home-state-desc">Tap the bookmark icon on any story to save it here.</p>
          </div>
        )}

        {!loading && bookmarks.length > 0 && (
          <div className="list-stack">
            {bookmarks.map((article) => (
              <article
                key={article.id}
                className="list-card"
                onClick={() => navigate(`/user/news/${article.id}`)}
              >
                <NewsImage src={article.imageUrl} alt={article.title} className="list-thumb" />
                <div className="list-card-body">
                  <span className="cat-pill" style={{ alignSelf: 'flex-start' }}>
                    {article.categoryLabel}
                  </span>
                  <h2 className="list-card-title">{article.title}</h2>
                  <span className="list-card-meta">
                    {formatRelativeTime(article.publishedAt)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

export default ProfileScreen
