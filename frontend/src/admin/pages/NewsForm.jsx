import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { adminApi } from '../adminApi'
import MediaPicker from '../../shared/media/MediaPicker'
import MultiPhotoPicker from '../../shared/media/MultiPhotoPicker'
import { RegionSelect, SocialLinksField } from './NewsFormFields'
import './newsForm.css'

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

const isPreset = (url) => IMAGE_PRESETS.some((img) => img.value === url)

const EMPTY_FORM = {
  title: '',
  summary: '',
  description: '',
  mainCategory: 'news',
  filterCategory: 'national',
  categoryLabel: 'India',
  imageUrl: '/images/news/supreme-court.svg', // stock image, used only when there are no photos
  images: [], // uploaded / linked photos; the first is the cover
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
  district: 'New Delhi',
  socialLinks: [],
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
  const [uploading, setUploading] = useState(0)
  const onUploadBusy = (busy) => setUploading((n) => n + (busy ? 1 : -1))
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
        const loaded = Object.fromEntries(
          Object.entries(EMPTY_FORM).map(([key, fallback]) => [key, key in art ? art[key] : fallback])
        )
        // Older news has one photo in imageUrl and no images list.
        if (!loaded.images?.length) loaded.images = art.imageUrl && !isPreset(art.imageUrl) ? [art.imageUrl] : []
        if (!isPreset(loaded.imageUrl)) loaded.imageUrl = IMAGE_PRESETS[0].value
        setForm(loaded)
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
      // The cover (imageUrl) is the first photo, else the chosen stock image.
      const payload = { ...form, imageUrl: form.images[0] || form.imageUrl }
      if (editingId) await adminApi.updateArticle(editingId, payload)
      else await adminApi.createArticle(payload)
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
              <span>
                Important line / highlight <small className="nf-hint">shown in bold between the headline and the story ({form.summary.length}/300)</small>
              </span>
              <textarea
                rows="2"
                maxLength={300}
                value={form.summary}
                onChange={(e) => setForm({ ...form, summary: e.target.value })}
                placeholder="One key line of the news, e.g. Water sprinkling increased on main roads due to rising pollution"
              />
            </label>

            <label className="field">
              <span>Description / Story Body</span>
              <textarea
                rows="6"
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
                <RegionSelect
                  state={form.state}
                  district={form.district}
                  city={form.city}
                  onChange={(region) => setForm((prev) => ({ ...prev, ...region }))}
                />
              </div>
              <div className="field-row">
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

            <div className="map-picker-box">
              <span className="map-picker-title">Photo &amp; video</span>
              <div className="nf-media-grid is-photos">
                <div>
                  <MultiPhotoPicker
                    value={form.images}
                    onChange={(images) => setForm((prev) => ({ ...prev, images }))}
                    onUpload={adminApi.uploadMedia}
                    onBusy={onUploadBusy}
                  />
                  {form.images.length === 0 && (
                    <label className="field nf-preset">
                      <span>No photo? Use a stock image</span>
                      <select value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}>
                        {IMAGE_PRESETS.map((img) => (
                          <option key={img.value} value={img.value}>{img.label}</option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                <MediaPicker
                  kind="video"
                  label="Video"
                  value={form.videoUrl}
                  onChange={(url) => setForm((prev) => ({ ...prev, videoUrl: url, hasVideo: Boolean(url) }))}
                  onUpload={adminApi.uploadMedia}
                  onBusy={onUploadBusy}
                />
              </div>
            </div>

            <SocialLinksField
              links={form.socialLinks}
              onChange={(socialLinks) => setForm((prev) => ({ ...prev, socialLinks }))}
            />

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

            <button type="submit" className="admin-btn-primary" disabled={saving || uploading > 0}>
              {saving ? 'Saving...' : uploading ? 'Uploading media...' : editingId ? 'Update Article' : 'Publish Article'}
            </button>
          </form>
      </section>
    </div>
  )
}

export default NewsForm
