import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { resolveMediaUrl } from '../../user/services/newsApi'
import { adminApi } from '../adminApi'

const FLAGS = [
  ['isBreaking', 'Breaking', 'is-red'],
  ['isFeatured', 'Featured', 'is-blue'],
  ['isTopHeadline', 'Headline', 'is-blue'],
  ['isTrending', 'Trending', 'is-blue'],
]

function NewsList() {
  const [articles, setArticles] = useState(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [zoneId, setZoneId] = useState('all')
  const [error, setError] = useState('')
  const zones = useOutletContext()?.newsroom?.zones || []
  const zoneName = (id) => zones.find((z) => z.id === id)?.name

  const load = useCallback(
    () =>
      adminApi
        .getArticles({ category, q: query, zoneId })
        .then((res) => setArticles(res.articles || []))
        .catch((err) => setError(err.message)),
    [category, query, zoneId]
  )

  useEffect(() => {
    load()
  }, [load])

  const run = async (action) => {
    setError('')
    try {
      await action()
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDelete = (art) => {
    if (window.confirm(`Delete "${art.title}"?`)) run(() => adminApi.deleteArticle(art.id))
  }

  return (
    <>
      {error && <div className="admin-banner is-error">{error}</div>}
      <section className="admin-panel">
        <div className="panel-head">
          <h2>All News ({articles?.length ?? 0})</h2>
          <Link to="/admin/news/new" className="admin-link-btn">+ Publish News</Link>
        </div>

        <div className="admin-filter-row">
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title, state, city..." />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="all">All Categories</option>
            <option value="news">News</option>
            <option value="my-places">My Places</option>
            <option value="arts-entertainment">Arts &amp; Entertainment</option>
            <option value="health-lifestyle">Health &amp; Lifestyle</option>
            <option value="tech-auto">Tech &amp; Auto</option>
            <option value="opinion">Opinion</option>
          </select>
          <select value={zoneId} onChange={(e) => setZoneId(e.target.value)} aria-label="Zone">
            <option value="all">All Zones</option>
            <option value="none">No zone</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>{z.name}</option>
            ))}
          </select>
        </div>

        {!articles ? (
          <p className="admin-muted">Loading news...</p>
        ) : articles.length === 0 ? (
          <p className="admin-muted">No news matches your filter.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Headline</th>
                  <th>Category</th>
                  <th>Engagement</th>
                  <th>Show as</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((art) => (
                  <tr key={art.id}>
                    <td><img src={resolveMediaUrl(art.imageUrl)} alt="" className="admin-art-thumb" /></td>
                    <td>
                      <strong>{art.title}</strong>
                      <p className="admin-art-meta">
                        {(art.language || 'en').toUpperCase()} • {[art.city, art.state].filter(Boolean).join(', ')}
                        {art.zoneId && zoneName(art.zoneId) && <> • Zone: {zoneName(art.zoneId)}</>}
                      </p>
                    </td>
                    <td>{art.categoryLabel}</td>
                    <td className="admin-art-stats">
                      <span title="Views">👁 {art.views || 0}</span>
                      <span title="Likes">♥ {art.likes || 0}</span>
                      <Link title="Comments" to={`/admin/comments?articleId=${encodeURIComponent(art.id)}`}>💬 {art.commentCount || 0}</Link>
                      <span title="Shares">↗ {art.shareCount || 0}</span>
                    </td>
                    <td>
                      <div className="admin-art-flags">
                        {FLAGS.map(([key, label, onClass]) => (
                          <button
                            key={key}
                            type="button"
                            className={`flag-btn ${art[key] ? onClass : ''}`}
                            aria-pressed={Boolean(art[key])}
                            onClick={() => run(() => adminApi.updateArticle(art.id, { [key]: !art[key] }))}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div className="newsroom-actions">
                        <Link to={`/admin/news/${art.id}/edit`} className="admin-btn-secondary">Edit</Link>
                        <button type="button" className="admin-btn-ghost" onClick={() => handleDelete(art)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

export default NewsList
