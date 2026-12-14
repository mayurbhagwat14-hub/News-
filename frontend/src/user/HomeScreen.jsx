import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import appLogo from '../assets/splash-logo.jpg'
import BottomNav from './components/BottomNav'
import HomeSkeleton from './components/HomeSkeleton'
import CategoryIcon from './components/CategoryIcon'
import { LANGUAGES, getSavedLanguage } from './config/languages'
import { DISTRICTS, STATES, getSavedLocation, saveLocation } from './config/regions'
import NewsImage from './components/NewsImage'
import { newsApi } from './services/newsApi'
import { userAuthApi, userSession } from './services/userAuth'
import { savedZone, zoneApi } from './services/zoneApi'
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
  // Admin-drawn zone the user's location falls in: its news is shown first.
  const [zone, setZone] = useState(savedZone.get)

  // Chosen on the language screen; the header button opens it again.
  const [activeLanguage] = useState(getSavedLanguage)
  const languageName = LANGUAGES.find((l) => l.code === activeLanguage)?.name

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
      const [catRes, notifRes] = await Promise.all([
        newsApi.getCategories(),
        newsApi.getNotifications(),
      ])
      setMainCategories(catRes.mainCategories || [])
      setFilterTabs(catRes.filterTabs || [])
      setUnreadCount(notifRes.unreadCount || 0)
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

      try {
        const data = await newsApi.getHomeFeed({
          category: activeCategory,
          filter: activeFilter,
          state: selectedState !== 'all' ? selectedState : '',
          district: selectedDistrict !== 'all' ? selectedDistrict : '',
          language: activeLanguage,
          zoneId: zone?.id || '',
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
    [activeCategory, activeFilter, selectedState, selectedDistrict, activeLanguage, zone]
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

  const detectZoneAt = useCallback(async (lat, lng) => {
    if (lat == null || lng == null) return
    try {
      const res = await zoneApi.detect(lat, lng)
      const detected = res.zone ? { id: res.zone.id, name: res.zone.name } : null
      savedZone.set(detected)
      setZone(detected)
      if (detected && userSession.isLoggedIn()) userAuthApi.setZone(detected.id).catch(() => {})
    } catch {
      // Keep the last known zone if detection fails
    }
  }, [])

  const applyDetectedGeo = useCallback((geo) => {
    if (!geo) return
    detectZoneAt(geo.latitude, geo.longitude)
    if (geo.state) setSelectedState(geo.state)
    if (geo.city) setSelectedDistrict(geo.city)
    if (geo.city || geo.state) {
      setLocNotice(`Showing news near ${[geo.city, geo.state].filter(Boolean).join(', ')}`)
    }
  }, [detectZoneAt])

  const detectLocationWithFallback = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setDetectingLoc(true)
      setLocNotice('')
    }

    const fallbackToIp = async () => {
      try {
        const ipGeo = await newsApi.detectIpLocation()
        applyDetectedGeo(ipGeo)
      } catch {
        if (!silent) setLocNotice('Could not detect location. Select State/City manually.')
      } finally {
        if (!silent) setDetectingLoc(false)
      }
    }

    if (!navigator.geolocation) {
      await fallbackToIp()
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const geo = await newsApi.reverseGeocode(pos.coords.latitude, pos.coords.longitude)
          applyDetectedGeo(geo)
        } catch {
          await fallbackToIp()
          return
        } finally {
          if (!silent) setDetectingLoc(false)
        }
      },
      async () => {
        await fallbackToIp()
      },
      { timeout: 6000 }
    )
  }, [applyDetectedGeo])

  useEffect(() => {
    if (!sessionStorage.getItem('news.autoGeoDone')) {
      sessionStorage.setItem('news.autoGeoDone', '1')
      detectLocationWithFallback({ silent: true })
    }
  }, [detectLocationWithFallback])

  const handleDetectLocation = () => {
    detectLocationWithFallback({ silent: false })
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
      <div className="home-top">
        <header className="home-header">
          <div className="home-brand">
            <img src={appLogo} alt="News" className="home-brand-logo" />
            <span className="home-brand-name">{languageName}</span>
            {selectedState !== 'all' && (
              <button
                type="button"
                className="home-loc-badge"
                onClick={() => setActiveCategory('my-places')}
                title="Change location"
              >
                📍 {selectedDistrict !== 'all' ? selectedDistrict : selectedState}
              </button>
            )}
          </div>

          <div className="home-header-actions">
            <button
              type="button"
              className="icon-btn"
              aria-label="Search news"
              onClick={() => navigate('/user/search')}
            >
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <circle cx="10.5" cy="10.5" r="6.5" />
                <line x1="15.5" y1="15.5" x2="21" y2="21" />
              </svg>
            </button>

            <button
              type="button"
              className="icon-btn"
              aria-label="Change language"
              onClick={() => navigate('/user/language')}
            >
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v5" />
                <rect x="9" y="9" width="12" height="12" rx="1" />
                <path d="M6 12l3-6 2 4M7 10h3M12.500 18l2.500-6 2.500 6M13.500 16h3" />
              </svg>
            </button>

            <button
              type="button"
              className="icon-btn"
              aria-label="Notifications"
              onClick={() => navigate('/user/notifications')}
            >
              <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {unreadCount > 0 && (
                <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
              )}
            </button>
          </div>
        </header>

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
                <CategoryIcon id={cat.id} />
                {cat.label}
              </button>
            ))}
          </div>
        )}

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
                {tab.id === 'top-news' ? 'Top News' : tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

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
          {zone && <p className="location-notice">📍 Your zone: <strong>{zone.name}</strong> (zone news shown first)</p>}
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
