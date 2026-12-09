import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import NewsImage from './components/NewsImage'
import { newsApi } from './services/newsApi'
import { formatRelativeTime } from './utils/formatters'
import './HomeScreen.css'
import './SubScreens.css'

function SearchScreen() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        const res = await newsApi.getNewsList({ q: query.trim(), limit: 20 })
        setArticles(res.articles || [])
      } catch (err) {
        setError(err.message || 'Search failed.')
      } finally {
        setLoading(false)
      }
    }, 220)

    return () => clearTimeout(timer)
  }, [query])

  return (
    <div className="sub-shell">
      <header className="sub-header">
        <button type="button" className="sub-back-btn" onClick={() => navigate(-1)} aria-label="Back">
          ←
        </button>
        <h1 className="sub-title">Search News</h1>
      </header>

      <main className="sub-content">
        <div className="search-bar">
          <input
            type="search"
            className="search-input"
            placeholder="Search headlines, topics, or cities..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        </div>

        {loading && (
          <div className="list-stack">
            <div className="skeleton-box" style={{ height: 90 }} />
            <div className="skeleton-box" style={{ height: 90 }} />
          </div>
        )}

        {!loading && error && (
          <div className="home-state-card">
            <p className="home-state-title">Search error</p>
            <p className="home-state-desc">{error}</p>
          </div>
        )}

        {!loading && !error && articles.length === 0 && (
          <div className="home-state-card">
            <p className="home-state-title">No matching articles</p>
            <p className="home-state-desc">Try another keyword.</p>
          </div>
        )}

        {!loading && !error && articles.length > 0 && (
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
        )}
      </main>
    </div>
  )
}

export default SearchScreen
