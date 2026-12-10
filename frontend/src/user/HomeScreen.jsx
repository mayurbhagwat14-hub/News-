import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import appLogo from '../assets/splash-logo.jpg'
import BottomNav from './components/BottomNav'
import HomeSkeleton from './components/HomeSkeleton'
import { DISTRICTS, STATES, getSavedLocation, saveLocation } from './config/regions'
import NewsImage from './components/NewsImage'
import { newsApi } from './services/newsApi'
import { formatRelativeTime } from './utils/formatters'
import './HomeScreen.css'

/**
 * Mobile News Home Screen (/user/home) connected to backend APIs.
 */
function HomeScreen() {
  const navigate = useNavigate()

  const [mainCategories, setMainCategories] = useState([])
  const [filterTabs, setFilterTabs] = useState([])
  const [activeCategory, setActiveCategory] = useState('news')
  const [activeFilter, setActiveFilter] = useState('top-news')

  const [selectedState, setSelectedState] = useState(() => getSavedLocation().state)
  const [selectedDistrict, setSelectedDistrict] = useState(() => getSavedLocation().district)
  const [detectingLoc, setDetectingLoc] = useState(false)
  const [locNotice, setLocNotice] = useState('')

  const [languages, setLanguages] = useState([])
  const [activeLanguage, setActiveLanguage] = useState('all')

  const [homeData, setHomeData] = useState(null)
  const [featuredIndex, setFeaturedIndex] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const touchStartY = useRef(0)
  const [pullDistance, setPullDistance] = useState(0)

  const loadMetadata = useCallback(async () => {
    try {
      const [catRes, notifRes, langRes] = await Promise.all([
        newsApi.getCategories(),
        newsApi.getNotifications(),
        newsApi.getLanguages(),
      ])
      setMainCategories(catRes.mainCategories || [])
      setFilterTabs(catRes.filterTabs || [])
      setUnreadCount(notifRes.unreadCount || 0)
      setLanguages(langRes.languages || [])
    } catch {
      // Metadata errors are surfaced if home feed also fails
    }
  }, [])

  const loadHomeFeed = useCallback(
    async ({ isRefresh = false } = {}) => {
      if (isRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      setError('')

      const useLocation = activeCategory === 'my-places' || activeFilter === 'state'

      try {
        const data = await newsApi.getHomeFeed({
          category: activeCategory,
          filter: activeFilter,
          state: useLocation ? selectedState : '',
          district: useLocation ? selectedDistrict : '',
          language: activeLanguage,
        })
        setHomeData(data)
        setFeaturedIndex(0)
      } catch (err) {
        setError(err.message || 'Unable to load news right now.')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [activeCategory, activeFilter, selectedState, selectedDistrict, activeLanguage]
  )

  useEffect(() => {
    saveLocation({ state: selectedState, district: selectedDistrict })
  }, [selectedState, selectedDistrict])

  useEffect(() => {
    loadMetadata()
  }, [loadMetadata])

  useEffect(() => {
    loadHomeFeed()
  }, [loadHomeFeed])

  const handleToggleBookmark = async (e, articleId) => {
    e.stopPropagation()
    try {
      const res = await newsApi.toggleBookmark(articleId)
      setHomeData((prev) => {
        if (!prev) return prev
        const updateList = (list = []) =>
          list.map((item) =>
            item.id === articleId ? { ...item, isBookmarked: res.isBookmarked } : item
          )
        return {
          ...prev,
          featured: updateList(prev.featured),
          topHeadlines: updateList(prev.topHeadlines),
          trending: updateList(prev.trending),
          breaking:
            prev.breaking?.id === articleId
              ? { ...prev.breaking, isBookmarked: res.isBookmarked }
              : prev.breaking,
        }
      })
    } catch {
      // Keep existing state if toggle fails
    }
  }

  const handleTouchStart = (e) => {
    if (window.scrollY === 0) {
      touchStartY.current = e.touches[0].clientY
    }
  }

  const handleTouchMove = (e) => {
    if (!touchStartY.current) return
    const delta = e.touches[0].clientY - touchStartY.current
    if (delta > 0 && window.scrollY === 0) {
      setPullDistance(Math.min(72, delta * 0.45))
    }
  }

  const handleTouchEnd = () => {
    if (pullDistance > 48 && !refreshing) {
      loadHomeFeed({ isRefresh: true })
      loadMetadata()
    }
    touchStartY.current = 0
    setPullDistance(0)
  }

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocNotice('Location not supported on this device.')
      return
    }
    setDetectingLoc(true)
    setLocNotice('')
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const geo = await newsApi.reverseGeocode(pos.coords.latitude, pos.coords.longitude)
          if (geo.state) setSelectedState(geo.state)
          setSelectedDistrict(geo.city || 'all')
          setLocNotice(
            geo.city || geo.state
              ? `Showing news near ${[geo.city, geo.state].filter(Boolean).join(', ')}`
              : 'Location detected.'
          )
        } catch (err) {
          setLocNotice(err.message || 'Map lookup failed.')
        } finally {
          setDetectingLoc(false)
        }
      },
      () => {
        setDetectingLoc(false)
        setLocNotice('Location permission denied. Select State/City manually.')
      },
      { timeout: 8000 }
    )
  }

  const showLocationBar = activeCategory === 'my-places' || activeFilter === 'state'
  const knownDistricts = DISTRICTS[selectedState] || []
  // Keep a typed or GPS-detected district selectable even if it is not in the list.
  const districtOptions =
    selectedDistrict === 'all' || knownDistricts.includes(selectedDistrict)
      ? knownDistricts
      : [selectedDistrict, ...knownDistricts]

  const featuredList = homeData?.featured || []
  const activeFeatured = featuredList[featuredIndex] || featuredList[0] || null
  const topHeadlines = (homeData?.topHeadlines || []).slice(0, 4)
  const trendingStories = homeData?.trending || []
  const breaking = homeData?.breaking || null

  const isEmpty =
    !loading &&
    !error &&
    featuredList.length === 0 &&
    topHeadlines.length === 0 &&
    trendingStories.length === 0

  return (
    <div
      className="home-shell"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Compact Header */}
      <header className="home-header">
        <div className="home-brand" onClick={() => navigate('/user/home')}>
          <img src={appLogo} alt="News" className="home-brand-logo" />
          <span className="home-brand-name">News</span>
        </div>

        <div className="home-header-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label="Search news"
            onClick={() => navigate('/user/search')}
          >
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="16.65" y1="16.65" x2="21" y2="21" />
            </svg>
          </button>

          <button
            type="button"
            className="icon-btn notif-btn"
            aria-label="Notifications"
            onClick={() => navigate('/user/notifications')}
          >
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {unreadCount > 0 && (
              <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>
        </div>
      </header>

      {/* Main News Categories */}
      {mainCategories.length > 0 && (
        <div className="main-cats-bar" role="tablist" aria-label="Main Categories">
          {mainCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat.id}
              className={`main-cat-tab ${activeCategory === cat.id ? 'is-active' : ''}`}
              onClick={() => setActiveCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {/* News Filter Chips */}
      {filterTabs.length > 0 && (
        <div className="filter-chips-bar" role="tablist" aria-label="News Filters">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === tab.id}
              className={`filter-chip ${activeFilter === tab.id ? 'is-active' : ''}`}
              onClick={() => (tab.path ? navigate(tab.path) : setActiveFilter(tab.id))}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Enabled Languages Strip (controlled by Admin toggles) */}
      {languages.length > 0 && (
        <div className="lang-strip" role="tablist" aria-label="Available Languages">
          <button
            type="button"
            className={`lang-pill ${activeLanguage === 'all' ? 'is-active' : ''}`}
            onClick={() => setActiveLanguage('all')}
          >
            All ({languages.length})
          </button>
          {languages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              className={`lang-pill ${activeLanguage === lang.code ? 'is-active' : ''}`}
              onClick={() => setActiveLanguage(lang.code)}
            >
              {lang.nativeName}
            </button>
          ))}
        </div>
      )}

      {/* State & City Map Location Bar (My Places / State filter) */}
      {showLocationBar && (
        <div className="location-bar">
          <div className="location-selects">
            <select
              aria-label="Select State"
              value={selectedState}
              onChange={(e) => {
                setSelectedState(e.target.value)
                setSelectedDistrict('all')
              }}
            >
              <option value="all">All States</option>
              {STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>

            <select
              aria-label="Select District"
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
            >
              <option value="all">All Districts</option>
              {districtOptions.map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="detect-loc-btn"
              onClick={handleDetectLocation}
              disabled={detectingLoc}
            >
              {detectingLoc ? 'Locating...' : '📍 Detect'}
            </button>
          </div>
          {locNotice && <p className="location-notice">{locNotice}</p>}
        </div>
      )}

      {(pullDistance > 12 || refreshing) && (
        <div className="pull-indicator">
          {refreshing ? 'Refreshing news...' : 'Release to refresh'}
        </div>
      )}

      <main className="home-content">
        {loading && <HomeSkeleton />}

        {!loading && error && (
          <div className="home-state-card" role="alert">
            <p className="home-state-title">Could not load news</p>
            <p className="home-state-desc">{error}</p>
            <button type="button" className="retry-btn" onClick={() => loadHomeFeed()}>
              Retry
            </button>
          </div>
        )}

        {isEmpty && (
          <div className="home-state-card">
            <p className="home-state-title">No stories available</p>
            <p className="home-state-desc">
              Try switching categories or filters to explore more news.
            </p>
          </div>
        )}

        {!loading && !error && !isEmpty && (
          <>
            {/* Breaking News Ticker */}
            {breaking && (
              <button
                type="button"
                className="breaking-ticker"
                onClick={() => navigate(`/user/news/${breaking.id}`)}
              >
                <span className="breaking-pill">
                  <span aria-hidden="true">⚡</span> Breaking News
                </span>
                <span className="breaking-text">{breaking.title}</span>
                <span className="breaking-arrow" aria-hidden="true">›</span>
              </button>
            )}

            {/* Featured / Main News Card */}
            {activeFeatured && (
              <section className="featured-section" aria-label="Featured Story">
                <article
                  className="featured-card"
                  onClick={() => navigate(`/user/news/${activeFeatured.id}`)}
                >
                  <NewsImage
                    src={activeFeatured.imageUrl}
                    alt={activeFeatured.title}
                    className="featured-media"
                    loading="eager"
                  />
                  <div className="featured-overlay" />

                  <div className="featured-top-row">
                    <span className="cat-pill">{activeFeatured.categoryLabel}</span>
                    <div className="featured-top-right">
                      <span className="time-pill">
                        <ClockIcon />
                        {formatRelativeTime(activeFeatured.publishedAt)}
                      </span>
                      <button
                        type="button"
                        className={`bookmark-pill ${activeFeatured.isBookmarked ? 'is-saved' : ''}`}
                        aria-label={activeFeatured.isBookmarked ? 'Remove bookmark' : 'Save bookmark'}
                        onClick={(e) => handleToggleBookmark(e, activeFeatured.id)}
                      >
                        <BookmarkIcon filled={activeFeatured.isBookmarked} />
                      </button>
                    </div>
                  </div>

                  {activeFeatured.hasVideo && (
                    <span className="video-badge" aria-label="Video story">
                      ▶ Video
                    </span>
                  )}

                  <div className="featured-bottom">
                    <h2 className="featured-headline">{activeFeatured.title}</h2>
                    {featuredList.length > 1 && (
                      <div
                        className="featured-dots"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {featuredList.map((item, idx) => (
                          <button
                            key={item.id}
                            type="button"
                            aria-label={`Featured story ${idx + 1}`}
                            className={`featured-dot ${idx === featuredIndex ? 'is-active' : ''}`}
                            onClick={() => setFeaturedIndex(idx)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              </section>
            )}

            {/* Top Headlines */}
            {topHeadlines.length > 0 && (
              <section className="home-section">
                <div className="section-header">
                  <h2 className="section-title">Top Headlines</h2>
                  <button
                    type="button"
                    className="see-all-btn"
                    onClick={() => navigate('/user/headlines')}
                  >
                    See All →
                  </button>
                </div>

                <div className="headlines-grid">
                  {topHeadlines.map((article) => (
                    <article
                      key={article.id}
                      className="headline-card"
                      onClick={() => navigate(`/user/news/${article.id}`)}
                    >
                      <div className="headline-thumb-wrap">
                        <NewsImage
                          src={article.imageUrl}
                          alt={article.title}
                          className="headline-thumb"
                        />
                        <span className="cat-pill cat-pill-sm">{article.categoryLabel}</span>
                      </div>

                      <div className="headline-body">
                        <h3 className="headline-title">{article.title}</h3>
                        <div className="headline-meta">
                          <span className="meta-left">
                            <ClockIcon />
                            <span>{formatRelativeTime(article.publishedAt)}</span>
                            <span className="meta-sep">|</span>
                            <CommentIcon />
                            <span>{article.engagementCount ?? 0}</span>
                          </span>
                          <button
                            type="button"
                            className={`mini-bookmark ${article.isBookmarked ? 'is-saved' : ''}`}
                            aria-label="Bookmark article"
                            onClick={(e) => handleToggleBookmark(e, article.id)}
                          >
                            <BookmarkIcon filled={article.isBookmarked} size={14} />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* Trending Stories */}
            {trendingStories.length > 0 && (
              <section className="home-section">
                <div className="section-header">
                  <h2 className="section-title">Trending Stories</h2>
                  <button
                    type="button"
                    className="see-all-btn"
                    onClick={() => navigate('/user/trending')}
                  >
                    See All →
                  </button>
                </div>

                <div className="trending-row">
                  {trendingStories.map((article) => (
                    <article
                      key={article.id}
                      className="trending-card"
                      onClick={() => navigate(`/user/news/${article.id}`)}
                    >
                      <div className="trending-thumb-wrap">
                        <NewsImage
                          src={article.imageUrl}
                          alt={article.title}
                          className="trending-thumb"
                        />
                        <span className="cat-pill cat-pill-sm">{article.categoryLabel}</span>
                      </div>
                      <div className="trending-body">
                        <h3 className="trending-title">{article.title}</h3>
                        <div className="trending-meta">
                          <ClockIcon />
                          <span>{formatRelativeTime(article.publishedAt)}</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <BottomNav />
    </div>
  )
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.1">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15 14" />
    </svg>
  )
}

function CommentIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

function BookmarkIcon({ filled = false, size = 15 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  )
}

export default HomeScreen
