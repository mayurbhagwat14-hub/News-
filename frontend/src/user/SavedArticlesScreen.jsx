import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import NewsImage from './components/NewsImage'
import { newsApi } from './services/newsApi'
import { formatRelativeTime } from './utils/formatters'
import './HomeScreen.css'
import './SubScreens.css'

function SavedArticlesScreen() {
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
    <div className="sub-shell">
      <header className="sub-header">
        <button type="button" className="sub-back-btn" onClick={() => navigate(-1)} aria-label="Back">
          ←
        </button>
        <h1 className="sub-title">Saved Articles</h1>
      </header>

      <main className="sub-content">
        {loading && <div className="skeleton-box" style={{ height: 96 }} />}

        {!loading && bookmarks.length === 0 && (
          <div className="home-state-card">
            <p className="home-state-title">No saved articles yet</p>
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
    </div>
  )
}

export default SavedArticlesScreen
