import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import NewsImage from './components/NewsImage'
import { newsApi } from './services/newsApi'
import { formatRelativeTime } from './utils/formatters'
import './HomeScreen.css'
import './SubScreens.css'

function NewsDetailScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [article, setArticle] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadArticle = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await newsApi.getArticle(id)
      setArticle(data.article)
    } catch (err) {
      setError(err.message || 'Unable to load article.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadArticle()
  }, [id])

  const handleBookmark = async () => {
    if (!article) return
    try {
      const res = await newsApi.toggleBookmark(article.id)
      setArticle((prev) => ({ ...prev, isBookmarked: res.isBookmarked }))
    } catch {
      // Ignore transient toggle error
    }
  }

  return (
    <div className="sub-shell">
      <header className="sub-header">
        <button type="button" className="sub-back-btn" onClick={() => navigate(-1)} aria-label="Back">
          ←
        </button>
        <h1 className="sub-title">Story Details</h1>
        {article && (
          <button
            type="button"
            className="retry-btn"
            onClick={handleBookmark}
          >
            {article.isBookmarked ? 'Saved' : 'Save'}
          </button>
        )}
      </header>

      <main className="sub-content">
        {loading && <div className="skeleton-box skeleton-featured" />}

        {!loading && error && (
          <div className="home-state-card">
            <p className="home-state-title">Could not load story</p>
            <p className="home-state-desc">{error}</p>
            <button type="button" className="retry-btn" onClick={loadArticle}>
              Retry
            </button>
          </div>
        )}

        {!loading && !error && article && (
          <article>
            <NewsImage src={article.imageUrl} alt={article.title} className="detail-hero" loading="eager" />
            <div className="detail-meta-row">
              <span className="cat-pill">{article.categoryLabel}</span>
              <span className="detail-time">{formatRelativeTime(article.publishedAt)}</span>
            </div>
            <h2 className="detail-headline">{article.title}</h2>
            <p className="detail-byline">
              By {article.author} • {article.location}
            </p>
            <p className="detail-body">{article.description}</p>
          </article>
        )}
      </main>
    </div>
  )
}

export default NewsDetailScreen
