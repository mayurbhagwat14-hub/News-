import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import PhotoGallery from './components/PhotoGallery'
import CommentsSheet from './components/CommentsSheet'
import ShareSheet from './components/ShareSheet'
import { shareNews } from './components/shareNews'
import { compactCount, useEngagement } from './components/useEngagement'
import { newsApi } from './services/newsApi'
import { formatRelativeTime } from './utils/formatters'
import { platformOf } from '../shared/socialPlatforms'
import './HomeScreen.css'
import './SubScreens.css'
import './Portal.css'

function NewsDetailScreen() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [article, setArticle] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sheet, setSheet] = useState(null) // 'comments' | 'share' | null
  const { items, patch, toggleLike, requireLogin } = useEngagement(article ? [article.id] : [])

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
            {/\.(mp4|webm|ogg)(\?|$)/i.test(article.videoUrl || '') ? (
              <>
                <video src={article.videoUrl} className="detail-video" controls playsInline />
                {article.images?.length > 0 && <PhotoGallery images={article.images} alt={article.title} className="detail-hero" />}
              </>
            ) : (
              <PhotoGallery
                images={article.images?.length ? article.images : [article.imageUrl]}
                alt={article.title}
                className="detail-hero"
              />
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
            {article.socialLinks?.length > 0 && (
              <div className="detail-social">
                <small>Also on</small>
                {article.socialLinks.map((link) => {
                  const p = platformOf(link.platform)
                  return (
                    <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" style={{ "--social": p.color }}>
                      <span aria-hidden="true">{p.icon}</span> {p.label}
                    </a>
                  )
                })}
              </div>
            )}
            {(() => {
              const stat = { likes: article.likes || 0, comments: article.commentCount || 0, shares: article.shareCount || 0, views: article.views || 0, ...items[article.id] }
              return (
                <div className="eg-bar">
                  <button type="button" className={stat.liked ? 'is-liked' : ''} aria-pressed={Boolean(stat.liked)} onClick={() => toggleLike(article.id)}>
                    <b aria-hidden="true">{stat.liked ? '♥' : '♡'}</b> {compactCount(stat.likes)}
                  </button>
                  <button type="button" onClick={() => setSheet('comments')}>
                    <b aria-hidden="true">💬</b> {compactCount(stat.comments)}
                  </button>
                  <button type="button" onClick={() => shareNews(article, () => setSheet('share'), (shares) => patch(article.id, { shares }))}>
                    <b aria-hidden="true">↗</b> {compactCount(stat.shares)}
                  </button>
                  <span className="eg-views">👁 {compactCount(stat.views)} views</span>
                </div>
              )
            })()}
            {/^https?:/i.test(article.videoUrl || '') && !/\.(mp4|webm|ogg)(\?|$)/i.test(article.videoUrl) && (
              <div className="detail-actions">
                <a className="portal-btn" href={article.videoUrl} target="_blank" rel="noreferrer">
                  ▶ Watch Video
                </a>
              </div>
            )}
            {sheet === 'comments' && (
              <CommentsSheet
                articleId={article.id}
                onClose={() => setSheet(null)}
                onCount={(comments) => patch(article.id, { comments })}
                requireLogin={requireLogin}
              />
            )}
            {sheet === 'share' && (
              <ShareSheet article={article} onClose={() => setSheet(null)} onShared={(shares) => patch(article.id, { shares })} />
            )}
          </article>
        )}
      </main>
    </div>
  )
}

export default NewsDetailScreen
