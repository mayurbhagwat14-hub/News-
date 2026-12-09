import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import appLogo from '../assets/splash-logo.jpg'
import { resolveMediaUrl } from '../user/services/newsApi'
import { adminApi } from './adminApi'
import './AdminPortal.css'

const IMAGE_PRESETS = [
  { label: 'Supreme Court', value: '/images/news/supreme-court.svg' },
  { label: 'India Gate', value: '/images/news/india-gate.svg' },
  { label: 'Parliament Briefing', value: '/images/news/parliament-briefing.svg' },
  { label: 'Global Summit', value: '/images/news/global-summit.svg' },
  { label: 'Markets Rally', value: '/images/news/markets-rally.svg' },
  { label: 'AI Chip', value: '/images/news/ai-chip.svg' },
  { label: 'Cricket Stadium', value: '/images/news/cricket-stadium.svg' },
  { label: 'Cinema Stage', value: '/images/news/cinema-stage.svg' },
]

const EMPTY_FORM = {
  title: '',
  description: '',
  mainCategory: 'news',
  filterCategory: 'national',
  categoryLabel: 'India',
  imageUrl: '/images/news/supreme-court.svg',
  author: 'News Desk',
  language: 'en',
  state: 'Delhi',
  city: 'New Delhi',
  latitude: 28.6139,
  longitude: 77.209,
  isFeatured: false,
  isBreaking: false,
  isTopHeadline: true,
  isTrending: false,
  hasVideo: false,
}

function AdminPortal() {
  const [stats, setStats] = useState(null)
  const [languages, setLanguages] = useState([])
  const [articles, setArticles] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [filterCat, setFilterCat] = useState('all')

  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)

  const [placeQuery, setPlaceQuery] = useState('')
  const [placeResults, setPlaceResults] = useState([])
  const [searchingPlace, setSearchingPlace] = useState(false)

  const [notifTitle, setNotifTitle] = useState('')
  const [notifArticleId, setNotifArticleId] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const [statsRes, langRes, listRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.getLanguages(),
        adminApi.getArticles({ category: filterCat, q: searchQuery }),
      ])
      setStats(statsRes)
      setLanguages(langRes.languages || [])
      setArticles(listRes.articles || [])
      if (!notifArticleId && listRes.articles?.length > 0) {
        setNotifArticleId(listRes.articles[0].id)
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load admin data.')
    } finally {
      setLoading(false)
    }
  }, [filterCat, searchQuery, notifArticleId])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const handlePlaceSearch = async () => {
    if (!placeQuery.trim()) return
    setSearchingPlace(true)
    try {
      const res = await adminApi.searchPlaces(placeQuery.trim())
      setPlaceResults(res.places || [])
    } catch (err) {
      setErrorMsg(err.message || 'Map lookup failed.')
    } finally {
      setSearchingPlace(false)
    }
  }

  const handleSelectPlace = (place) => {
    setForm((prev) => ({
      ...prev,
      city: place.city || prev.city,
      state: place.state || prev.state,
      latitude: place.latitude ?? null,
      longitude: place.longitude ?? null,
    }))
    setPlaceResults([])
    setPlaceQuery(`${place.city}${place.state ? `, ${place.state}` : ''}`)
  }

  const handleSubmitArticle = async (e) => {
    e.preventDefault()
    setSaving(true)
    setStatusMsg('')
    setErrorMsg('')
    try {
      if (editingId) {
        await adminApi.updateArticle(editingId, form)
        setStatusMsg('Article updated successfully.')
      } else {
        await adminApi.createArticle(form)
        setStatusMsg('New article published.')
      }
      setForm(EMPTY_FORM)
      setEditingId(null)
      await loadDashboard()
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save article.')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (art) => {
    setEditingId(art.id)
    setForm({
      title: art.title || '',
      description: art.description || '',
      mainCategory: art.mainCategory || 'news',
      filterCategory: art.filterCategory || 'national',
      categoryLabel: art.categoryLabel || 'India',
      imageUrl: art.imageUrl || '/images/news/supreme-court.svg',
      author: art.author || 'News Desk',
      language: art.language || 'en',
      state: art.state || '',
      city: art.city || '',
      latitude: art.latitude ?? null,
      longitude: art.longitude ?? null,
      isFeatured: Boolean(art.isFeatured),
      isBreaking: Boolean(art.isBreaking),
      isTopHeadline: Boolean(art.isTopHeadline),
      isTrending: Boolean(art.isTrending),
      hasVideo: Boolean(art.hasVideo),
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDelete = async (id) => {
    setErrorMsg('')
    setStatusMsg('')
    try {
      await adminApi.deleteArticle(id)
      setStatusMsg('Article deleted.')
      if (editingId === id) {
        setEditingId(null)
        setForm(EMPTY_FORM)
      }
      await loadDashboard()
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete article.')
    }
  }

  const handleQuickFlag = async (art, field) => {
    try {
      await adminApi.updateArticle(art.id, { [field]: !art[field] })
      await loadDashboard()
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update flag.')
    }
  }

  const handleToggleLanguage = async (lang) => {
    setErrorMsg('')
    try {
      await adminApi.toggleLanguage(lang.code, !lang.enabled)
      setStatusMsg(
        `${lang.name} (${lang.nativeName}) ${!lang.enabled ? 'enabled' : 'disabled'} in User App.`
      )
      await loadDashboard()
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update language visibility.')
    }
  }

  const handleBroadcast = async (e) => {
    e.preventDefault()
    if (!notifTitle.trim()) return
    setErrorMsg('')
    setStatusMsg('')
    try {
      await adminApi.broadcastNotification({
        title: notifTitle.trim(),
        articleId: notifArticleId || undefined,
      })
      setNotifTitle('')
      setStatusMsg('Notification sent to user app.')
      await loadDashboard()
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send notification.')
    }
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-brand">
          <img src={appLogo} alt="News" className="admin-logo" />
          <div>
            <h1 className="admin-title">News Admin</h1>
            <p className="admin-subtitle">Manage articles, state/city locations & alerts</p>
          </div>
        </div>
        <Link to="/user/home" className="admin-link-btn">
          Open User App →
        </Link>
      </header>

      {statusMsg && <div className="admin-banner is-success">{statusMsg}</div>}
      {errorMsg && <div className="admin-banner is-error">{errorMsg}</div>}

      {/* Stats Grid */}
      {stats && (
        <section className="admin-stats-grid" aria-label="App Statistics">
          <div className="stat-card">
            <span className="stat-val">{stats.totalArticles}</span>
            <span className="stat-lbl">Articles</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.breakingCount}</span>
            <span className="stat-lbl">Breaking</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.featuredCount}</span>
            <span className="stat-lbl">Featured</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.topHeadlinesCount}</span>
            <span className="stat-lbl">Headlines</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.totalViews}</span>
            <span className="stat-lbl">Total Views</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">{stats.unreadNotifications}</span>
            <span className="stat-lbl">Unread Alerts</span>
          </div>
          <div className="stat-card">
            <span className="stat-val">
              {stats.enabledLanguagesCount}/{stats.totalLanguagesCount}
            </span>
            <span className="stat-lbl">Active Languages</span>
          </div>
        </section>
      )}

      {/* Languages Visibility Manager */}
      <section className="admin-panel admin-lang-panel" aria-label="Language Visibility">
        <div className="panel-head">
          <h2>App Languages ({languages.filter((l) => l.enabled).length} of {languages.length} ON)</h2>
          <span className="admin-muted">Turn off a language to hide its cards from the User App</span>
        </div>
        <div className="lang-cards-grid">
          {languages.map((lang) => (
            <div key={lang.code} className={`lang-card ${lang.enabled ? 'is-on' : 'is-off'}`}>
              <div className="lang-card-info">
                <strong>{lang.name}</strong>
                <span>{lang.nativeName} • {lang.articleCount} articles</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={lang.enabled}
                className={`lang-switch ${lang.enabled ? 'is-on' : ''}`}
                onClick={() => handleToggleLanguage(lang)}
              >
                <span className="lang-switch-knob" />
                <span className="lang-switch-text">{lang.enabled ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      <div className="admin-grid">
        {/* Publish / Edit Article Form */}
        <section className="admin-panel">
          <div className="panel-head">
            <h2>{editingId ? 'Edit Article' : 'Publish News Article'}</h2>
            {editingId && (
              <button
                type="button"
                className="admin-btn-ghost"
                onClick={() => {
                  setEditingId(null)
                  setForm(EMPTY_FORM)
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form className="admin-form" onSubmit={handleSubmitArticle}>
            <label className="field">
              <span>Headline</span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Enter news headline..."
              />
            </label>

            <label className="field">
              <span>Description / Story Body</span>
              <textarea
                rows="3"
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Write the full article summary..."
              />
            </label>

            <div className="field-row">
              <label className="field">
                <span>Main Category</span>
                <select
                  value={form.mainCategory}
                  onChange={(e) => setForm({ ...form, mainCategory: e.target.value })}
                >
                  <option value="news">News</option>
                  <option value="my-places">My Places</option>
                  <option value="arts-entertainment">Arts &amp; Entertainment</option>
                  <option value="health-lifestyle">Health &amp; Lifestyle</option>
                  <option value="tech-auto">Tech &amp; Auto</option>
                  <option value="opinion">Opinion</option>
                </select>
              </label>

              <label className="field">
                <span>Filter Tab</span>
                <select
                  value={form.filterCategory}
                  onChange={(e) => setForm({ ...form, filterCategory: e.target.value })}
                >
                  <option value="national">India / National</option>
                  <option value="state">State</option>
                  <option value="world">World</option>
                  <option value="business">Business</option>
                  <option value="politics">Politics</option>
                  <option value="sports">Sports</option>
                  <option value="technology">Technology</option>
                  <option value="entertainment">Entertainment</option>
                </select>
              </label>

              <label className="field">
                <span>Badge Label</span>
                <input
                  type="text"
                  value={form.categoryLabel}
                  onChange={(e) => setForm({ ...form, categoryLabel: e.target.value })}
                  placeholder="India, State, Tech..."
                />
              </label>
            </div>

            {/* Map API State/City Lookup */}
            <div className="map-picker-box">
              <span className="map-picker-title">Location (Map API State &amp; City Lookup)</span>
              <div className="map-search-row">
                <input
                  type="text"
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  placeholder="Search city or state on Map (e.g. Jaipur, Pune)..."
                />
                <button
                  type="button"
                  className="admin-btn-secondary"
                  onClick={handlePlaceSearch}
                  disabled={searchingPlace}
                >
                  {searchingPlace ? 'Searching...' : 'Find on Map'}
                </button>
              </div>

              {placeResults.length > 0 && (
                <ul className="place-results">
                  {placeResults.map((p, idx) => (
                    <li key={`${p.latitude}-${idx}`}>
                      <button type="button" onClick={() => handleSelectPlace(p)}>
                        <strong>{p.city || p.state}</strong>
                        <span>{p.displayName}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="field-row">
                <label className="field">
                  <span>State</span>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    placeholder="e.g. Maharashtra"
                  />
                </label>
                <label className="field">
                  <span>City</span>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="e.g. Mumbai"
                  />
                </label>
                <label className="field">
                  <span>Author</span>
                  <input
                    type="text"
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    placeholder="News Desk"
                  />
                </label>
                <label className="field">
                  <span>Language</span>
                  <select
                    value={form.language}
                    onChange={(e) => setForm({ ...form, language: e.target.value })}
                  >
                    {languages.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.name} ({l.nativeName})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="field-row">
              <label className="field">
                <span>Backend Image Preset</span>
                <select
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                >
                  {IMAGE_PRESETS.map((img) => (
                    <option key={img.value} value={img.value}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Image Path / URL</span>
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                />
              </label>
            </div>

            <div className="toggle-row">
              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={form.isBreaking}
                  onChange={(e) => setForm({ ...form, isBreaking: e.target.checked })}
                />
                Breaking News
              </label>
              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                />
                Featured
              </label>
              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={form.isTopHeadline}
                  onChange={(e) => setForm({ ...form, isTopHeadline: e.target.checked })}
                />
                Top Headline
              </label>
              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={form.isTrending}
                  onChange={(e) => setForm({ ...form, isTrending: e.target.checked })}
                />
                Trending
              </label>
              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={form.hasVideo}
                  onChange={(e) => setForm({ ...form, hasVideo: e.target.checked })}
                />
                Has Video
              </label>
            </div>

            <button type="submit" className="admin-btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Article' : 'Publish Article'}
            </button>
          </form>
        </section>

        {/* Right Column: Notification Broadcast + Articles Manager */}
        <div className="admin-side-col">
          <section className="admin-panel">
            <h2>Broadcast Alert</h2>
            <form className="admin-form" onSubmit={handleBroadcast}>
              <label className="field">
                <span>Notification Message</span>
                <input
                  type="text"
                  required
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="Breaking update for users..."
                />
              </label>
              <label className="field">
                <span>Link to Article</span>
                <select
                  value={notifArticleId}
                  onChange={(e) => setNotifArticleId(e.target.value)}
                >
                  {articles.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title.slice(0, 60)}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" className="admin-btn-secondary">
                Send Notification
              </button>
            </form>
          </section>

          <section className="admin-panel">
            <div className="panel-head">
              <h2>All Articles ({articles.length})</h2>
            </div>

            <div className="admin-filter-row">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, state, city..."
              />
              <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
                <option value="all">All Categories</option>
                <option value="news">News</option>
                <option value="my-places">My Places</option>
                <option value="arts-entertainment">Arts &amp; Entertainment</option>
                <option value="health-lifestyle">Health &amp; Lifestyle</option>
                <option value="tech-auto">Tech &amp; Auto</option>
                <option value="opinion">Opinion</option>
              </select>
            </div>

            {loading ? (
              <p className="admin-muted">Loading articles...</p>
            ) : articles.length === 0 ? (
              <p className="admin-muted">No articles match your filter.</p>
            ) : (
              <div className="admin-articles-list">
                {articles.map((art) => (
                  <article key={art.id} className="admin-article-row">
                    <img
                      src={resolveMediaUrl(art.imageUrl)}
                      alt={art.title}
                      className="admin-art-thumb"
                    />
                    <div className="admin-art-info">
                      <h3>{art.title}</h3>
                      <p className="admin-art-meta">
                        {art.categoryLabel} • {(art.language || 'en').toUpperCase()} • {art.city}, {art.state} • {art.views || 0} views
                      </p>
                      <div className="admin-art-flags">
                        <button
                          type="button"
                          className={`flag-btn ${art.isBreaking ? 'is-red' : ''}`}
                          onClick={() => handleQuickFlag(art, 'isBreaking')}
                        >
                          Breaking
                        </button>
                        <button
                          type="button"
                          className={`flag-btn ${art.isFeatured ? 'is-blue' : ''}`}
                          onClick={() => handleQuickFlag(art, 'isFeatured')}
                        >
                          Featured
                        </button>
                        <button
                          type="button"
                          className={`flag-btn ${art.isTopHeadline ? 'is-blue' : ''}`}
                          onClick={() => handleQuickFlag(art, 'isTopHeadline')}
                        >
                          Headline
                        </button>
                        <button
                          type="button"
                          className={`flag-btn ${art.isTrending ? 'is-blue' : ''}`}
                          onClick={() => handleQuickFlag(art, 'isTrending')}
                        >
                          Trending
                        </button>
                      </div>
                    </div>
                    <div className="admin-art-actions">
                      <button type="button" onClick={() => handleEdit(art)}>
                        Edit
                      </button>
                      <button
                        type="button"
                        className="is-danger"
                        onClick={() => handleDelete(art.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

export default AdminPortal
