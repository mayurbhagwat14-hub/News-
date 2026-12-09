import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BottomNav from './components/BottomNav'
import NewsImage from './components/NewsImage'
import { newsApi } from './services/newsApi'
import { formatRelativeTime } from './utils/formatters'
import './HomeScreen.css'
import './SubScreens.css'

function NewsListScreen({ title, type, showBottomNav = false }) {
  const navigate = useNavigate()
  const [articles, setArticles] = useState([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')

  const fetchList = useCallback(
    async (pageNum = 1, append = false) => {
      if (append) setLoadingMore(true)
      else setLoading(true)
      setError('')

      try {
        const res = await newsApi.getNewsList({ type, page: pageNum, limit: 6 })
        setArticles((prev) => (append ? [...prev, ...(res.articles || [])] : res.articles || []))
        setPage(pageNum)
        setHasMore(Boolean(res.hasMore))
      } catch (err) {
        setError(err.message || 'Unable to load articles.')
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [type]
  )

  useEffect(() => {
    fetchList(1, false)
  }, [fetchList])

  return (
    <div className={`sub-shell ${showBottomNav ? 'has-bottom-nav' : ''}`}>
      <header className="sub-header">
        {!showBottomNav && (
          <button type="button" className="sub-back-btn" onClick={() => navigate(-1)} aria-label="Back">
            ←
          </button>
        )}
        <h1 className="sub-title">{title}</h1>
      </header>

      <main className="sub-content">
        {loading && (
          <div className="list-stack">
            <div className="skeleton-box" style={{ height: 96 }} />
            <div className="skeleton-box" style={{ height: 96 }} />
            <div className="skeleton-box" style={{ height: 96 }} />
          </div>
        )}

        {!loading && error && (
          <div className="home-state-card">
            <p className="home-state-title">Could not load {title}</p>
            <p className="home-state-desc">{error}</p>
            <button type="button" className="retry-btn" onClick={() => fetchList(1, false)}>
              Retry
            </button>
          </div>
        )}

        {!loading && !error && articles.length === 0 && (
          <div className="home-state-card">
            <p className="home-state-title">No stories found</p>
            <p className="home-state-desc">Check back soon for new updates.</p>
          </div>
        )}

        {!loading && !error && articles.length > 0 && (
          <>
            <div className="list-stack">
              {articles.map((article) => (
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
                      {formatRelativeTime(article.publishedAt)} • {article.location}
                    </span>
                  </div>
                </article>
              ))}
            </div>

            {hasMore && (
              <button
                type="button"
                className="load-more-btn"
                disabled={loadingMore}
                onClick={() => fetchList(page + 1, true)}
              >
                {loadingMore ? 'Loading...' : 'Load More'}
              </button>
            )}
          </>
        )}
      </main>

      {showBottomNav && <BottomNav />}
    </div>
  )
}

export default NewsListScreen
