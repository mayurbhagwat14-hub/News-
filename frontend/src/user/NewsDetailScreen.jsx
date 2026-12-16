import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import NewsImage from './components/NewsImage'
import { newsApi } from './services/newsApi'
import { portalApi } from './services/portalApi'
import { formatRelativeTime } from './utils/formatters'
import './HomeScreen.css'
import './SubScreens.css'
import './Portal.css'

function NewsDetailScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [article, setArticle] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [liked, setLiked] = useState(() => localStorage.getItem(`news.liked.${id}`) === '1')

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

  const handleLike = async () => {
    try {
      const res = await portalApi.like(article.id, !liked)
      if (liked) localStorage.removeItem(`news.liked.${article.id}`)
      else localStorage.setItem(`news.liked.${article.id}`, '1')
      setLiked(!liked)
      setArticle((prev) => ({ ...prev, likes: res.likes }))
    } catch {
      // Keep the current like state if the request fails
    }
  }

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
            {/\.(mp4|webm|ogg)(\?|$)/i.test(article.videoUrl || '') ? (
              <video src={article.videoUrl} className="detail-video" controls playsInline />
            ) : (
              <NewsImage src={article.imageUrl} alt={article.title} className="detail-hero" loading="eager" />
            )}
            {article.imageCaption && <p className="detail-caption">{article.imageCaption}</p>}
            <div className="detail-meta-row">
              <span className="cat-pill">{article.categoryLabel}</span>
              <span className="detail-time">{formatRelativeTime(article.publishedAt)}</span>
            </div>
            <h2 className="detail-headline">{article.title}</h2>
            <p className="detail-byline">
              📍 {article.location}
              {article.eventAt && <> • 🗓 {new Date(article.eventAt).toLocaleString('en-IN', { dateStyle: 'medium', ...(article.eventAt.includes('T') ? { timeStyle: 'short' } : {}) })}</>}
            </p>
            {article.summary && <p className="detail-summary">{article.summary}</p>}
            <p className="detail-body">{article.description}</p>
            {article.tags?.length > 0 && (
              <div className="detail-tags">
                {article.tags.map((t) => <span key={t}>#{t}</span>)}
              </div>
            )}
            <div className="detail-actions">
              <button type="button" className={`portal-btn ${liked ? '' : 'is-outline'}`} onClick={handleLike}>
                ♥ {article.likes || 0} {liked ? 'Liked' : 'Like'}
              </button>
              {/^https?:/i.test(article.videoUrl || '') && (
                <a className="portal-btn" href={article.videoUrl} target="_blank" rel="noreferrer">
                  ▶ Watch Video
                </a>
              )}
            </div>
          </article>
        )}
      </main>
    </div>
  )
}

export default NewsDetailScreen
