import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import CommentsSheet from './components/CommentsSheet'
import ShareSheet from './components/ShareSheet'
import { shareNews } from './components/shareNews'
import { compactCount, useEngagement } from './components/useEngagement'
import { engagementApi } from './services/engagementApi'
import { newsApi, resolveMediaUrl } from './services/newsApi'
import { formatRelativeTime } from './utils/formatters'
import './ShortsScreen.css'

/**
 * Full-screen vertical News Shorts player (/user/shorts).
 */
function ShortsScreen() {
  const navigate = useNavigate()
  const [shorts, setShorts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [pausedMap, setPausedMap] = useState({})
  const [muted, setMuted] = useState(true)

  const containerRef = useRef(null)
  const [sheet, setSheet] = useState(null) // { kind: 'comments' | 'share', item }
  const { items, patch, toggleLike, requireLogin } = useEngagement(shorts.map((s) => s.id))
  const viewed = useRef(new Set())
  const activeId = shorts[activeIndex]?.id

  // A short counts as viewed after 2 seconds on screen (once per visit).
  useEffect(() => {
    if (!activeId || viewed.current.has(activeId)) return
    const timer = setTimeout(() => {
      viewed.current.add(activeId)
      engagementApi.view(activeId).then((res) => patch(activeId, { views: res.views })).catch(() => {})
    }, 2000)
    return () => clearTimeout(timer)
  }, [activeId, patch])

  const loadShorts = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await newsApi.getNewsList({ type: 'shorts', limit: 20 })
      setShorts(res.articles || [])
    } catch (err) {
      setError(err.message || 'Unable to load Shorts.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadShorts()
  }, [])

  const handleScroll = () => {
    const el = containerRef.current
    if (!el) return
    const nextIdx = Math.round(el.scrollTop / el.clientHeight)
    if (nextIdx !== activeIndex) {
      setActiveIndex(nextIdx)
    }
  }

  const togglePlay = (id) => {
    setPausedMap((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleBookmark = async (e, id) => {
    e.stopPropagation()
    try {
      const res = await newsApi.toggleBookmark(id)
      setShorts((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, isBookmarked: res.isBookmarked } : item
        )
      )
    } catch {
      // Keep current state
    }
  }

  const handleShare = (e, article) => {
    e.stopPropagation()
    shareNews(article, () => setSheet({ kind: 'share', item: article }), (shares) => patch(article.id, { shares }))
  }

  return (
    <div className="shorts-shell">
      <header className="shorts-top-bar">
        <span className="shorts-brand">News Shorts</span>
        <button
          type="button"
          className="shorts-mute-btn"
          onClick={() => setMuted((m) => !m)}
          aria-label={muted ? 'Unmute' : 'Mute'}
        >
          <i className={`fi ${muted ? 'fi-rr-volume-mute' : 'fi-rr-volume'}`} style={{ marginRight: 5 }} aria-hidden="true" />
          {muted ? 'Muted' : 'Sound'}
        </button>
      </header>

      {loading && (
        <div className="shorts-state">
          <div className="shorts-spinner" />
          <p>Loading video shorts...</p>
        </div>
      )}

      {!loading && error && (
        <div className="shorts-state">
          <p>{error}</p>
          <button type="button" className="retry-btn" onClick={loadShorts}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && shorts.length === 0 && (
        <div className="shorts-state">
          <p>No video shorts available right now.</p>
        </div>
      )}

      {!loading && !error && shorts.length > 0 && (
        <div
          ref={containerRef}
          className="shorts-feed"
          onScroll={handleScroll}
        >
          {shorts.map((item, idx) => {
            const isActive = idx === activeIndex
            const isPaused = Boolean(pausedMap[item.id])
            const stat = { likes: item.likes || 0, comments: item.commentCount || 0, shares: item.shareCount || 0, views: item.views || 0, ...items[item.id] }

            return (
              <section
                key={item.id}
                className="short-slide"
                onClick={() => togglePlay(item.id)}
              >
                {/* Video or Animated News Reel Frame */}
                {item.videoUrl ? (
                  <ShortVideoPlayer
                    src={resolveMediaUrl(item.videoUrl)}
                    poster={resolveMediaUrl(item.imageUrl)}
                    isActive={isActive}
                    isPaused={isPaused}
                    muted={muted}
                  />
                ) : (
                  <div className={`short-reel-stage ${isActive && !isPaused ? 'is-playing' : ''}`}>
                    <img
                      src={resolveMediaUrl(item.imageUrl)}
                      alt={item.title}
                      className="short-reel-bg"
                    />
                  </div>
                )}

                <div className="short-gradient" />

                {/* Animated Progress Bar */}
                <div className="short-progress-track">
                  <div
                    className={`short-progress-fill ${
                      isActive && !isPaused ? 'is-running' : ''
                    }`}
                  />
                </div>

                {/* Center Play/Pause Indicator */}
                {isPaused && (
                  <div className="short-pause-badge" aria-hidden="true">
                    ▶
                  </div>
                )}

                {/* Right-side Action Rail */}
                <div className="short-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className={`short-action-btn ${stat.liked ? 'is-liked' : ''}`}
                    aria-pressed={Boolean(stat.liked)}
                    onClick={() => toggleLike(item.id)}
                  >
                    <span className="short-action-circle">
                      <i className={`fi ${stat.liked ? 'fi-sr-heart' : 'fi-rr-heart'}`} />
                    </span>
                    <small>{compactCount(stat.likes)}</small>
                  </button>

                  <button
                    type="button"
                    className="short-action-btn"
                    onClick={() => setSheet({ kind: 'comments', item })}
                  >
                    <span className="short-action-circle"><i className="fi fi-rr-comment-alt" /></span>
                    <small>{compactCount(stat.comments)}</small>
                  </button>

                  <button
                    type="button"
                    className={`short-action-btn ${item.isBookmarked ? 'is-saved' : ''}`}
                    onClick={(e) => handleBookmark(e, item.id)}
                  >
                    <span className="short-action-circle">
                      <i className={`fi ${item.isBookmarked ? 'fi-sr-bookmark' : 'fi-rr-bookmark'}`} />
                    </span>
                    <small>{item.isBookmarked ? 'Saved' : 'Save'}</small>
                  </button>

                  <button
                    type="button"
                    className="short-action-btn"
                    onClick={(e) => handleShare(e, item)}
                  >
                    <span className="short-action-circle"><i className="fi fi-rr-share" /></span>
                    <small>{stat.shares ? compactCount(stat.shares) : 'Share'}</small>
                  </button>

                  <button
                    type="button"
                    className="short-action-btn"
                    onClick={() => navigate(`/user/news/${item.id}`)}
                  >
                    <span className="short-action-circle"><i className="fi fi-rr-document" /></span>
                    <small>{compactCount(stat.views)} views</small>
                  </button>
                </div>

                {/* Bottom Story Overlay */}
                <div className="short-info" onClick={(e) => e.stopPropagation()}>
                  <div className="short-badges">
                    <span className="short-cat-pill">{item.categoryLabel}</span>
                    <span className="short-loc-pill">
                      <i className="fi fi-rr-marker" style={{ marginRight: 4 }} aria-hidden="true" />
                      {item.city || item.location}
                    </span>
                  </div>
                  <h2
                    className="short-headline"
                    onClick={() => navigate(`/user/news/${item.id}`)}
                  >
                    {item.title}
                  </h2>
                  <p className="short-desc">{item.description}</p>
                  <span className="short-meta">
                    {item.location ? `📍 ${item.location} • ` : ''}{formatRelativeTime(item.publishedAt)}
                  </span>
                </div>
              </section>
            )
          })}
        </div>
      )}

      {sheet?.kind === 'comments' && (
        <CommentsSheet
          articleId={sheet.item.id}
          onClose={() => setSheet(null)}
          onCount={(comments) => patch(sheet.item.id, { comments })}
          requireLogin={requireLogin}
        />
      )}
      {sheet?.kind === 'share' && (
        <ShareSheet article={sheet.item} onClose={() => setSheet(null)} onShared={(shares) => patch(sheet.item.id, { shares })} />
      )}

      <BottomNav />
    </div>
  )
}

function ShortVideoPlayer({ src, poster, isActive, isPaused, muted }) {
  const videoRef = useRef(null)

  useEffect(() => {
    const vid = videoRef.current
    if (!vid) return
    if (isActive && !isPaused) {
      vid.play().catch(() => {})
    } else {
      vid.pause()
    }
  }, [isActive, isPaused])

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      className="short-video-el"
      loop
      playsInline
      muted={muted}
    />
  )
}

export default ShortsScreen
