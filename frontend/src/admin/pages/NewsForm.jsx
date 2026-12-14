import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { adminApi } from '../adminApi'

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
  videoUrl: '',
  contentType: 'article',
  district: '',
  // 'auto' = the zone the map point (latitude / longitude) falls in; '' = no zone.
  zoneId: 'auto',
}

function NewsForm() {
  const { id: editingId } = useParams()
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY_FORM)
  const zones = (useOutletContext()?.newsroom?.zones || []).filter((z) => z.isActive)
  const [languages, setLanguages] = useState([])
  const [placeQuery, setPlaceQuery] = useState('')
  const [placeResults, setPlaceResults] = useState([])
  const [searchingPlace, setSearchingPlace] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    adminApi
      .getLanguages()
      .then((res) => setLanguages(res.languages || []))
      .catch((err) => setErrorMsg(err.message))
  }, [])

  useEffect(() => {
    if (!editingId) return
    adminApi
      .getArticles()
      .then((res) => {
        const art = res.articles?.find((a) => a.id === editingId)
        if (!art) {
          setErrorMsg('News not found.')
          return
        }
        // Copy only the fields the form edits.
        setForm(
          Object.fromEntries(
            Object.entries(EMPTY_FORM).map(([key, fallback]) => [key, key in art ? art[key] : fallback])
          )
        )
      })
      .catch((err) => setErrorMsg(err.message))
  }, [editingId])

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
    setErrorMsg('')
    try {
      if (editingId) await adminApi.updateArticle(editingId, form)
      else await adminApi.createArticle(form)
      navigate('/admin/news')
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save news.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="adm-narrow">
      {errorMsg && <div className="admin-banner is-error">{errorMsg}</div>}
      <section className="admin-panel">
        <h2>{editingId ? 'Edit News' : 'Publish News'}</h2>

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
                  <option value="election">Election</option>
                  <option value="crime">Crime</option>
                  <option value="cricket">Cricket</option>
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

            <div className="field-row">
              <label className="field">
                <span>News Type</span>
                <select
                  value={form.contentType}
                  onChange={(e) => setForm({ ...form, contentType: e.target.value })}
                >
                  <option value="article">Article News</option>
                  <option value="video">Video News</option>
                  <option value="story">Story News</option>
                </select>
              </label>
              <label className="field">
                <span>District</span>
                <input
                  type="text"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  placeholder="e.g. Pune"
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
                <label className="field">
                  <span>Zone</span>
                  <select value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })}>
                    <option value="auto">Auto (from map location)</option>
                    <option value="">No zone (all users)</option>
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>{z.name}</option>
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

              <label className="field">
                <span>Video URL (for Shorts)</span>
                <input
                  type="text"
                  value={form.videoUrl}
                  onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                  placeholder="Optional MP4 URL..."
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
    </div>
  )
}

export default NewsForm
