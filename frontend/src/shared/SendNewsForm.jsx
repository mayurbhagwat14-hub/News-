import { useEffect, useState } from 'react'
import { RegionSelect, SocialLinksField } from '../admin/pages/NewsFormFields'
import '../admin/pages/newsForm.css'
import { LANGUAGES, getSavedLanguage } from '../user/config/languages'
import { newsApi } from '../user/services/newsApi'
import { portalApi } from '../user/services/portalApi'
import MediaPicker from './media/MediaPicker'
import MultiPhotoPicker from './media/MultiPhotoPicker'
import './newsUploadForm.css'

export const IMAGE_PRESETS = [
  { label: 'Supreme Court', value: '/images/news/supreme-court.svg' },
  { label: 'India Gate', value: '/images/news/india-gate.svg' },
  { label: 'Parliament Briefing', value: '/images/news/parliament-briefing.svg' },
  { label: 'Global Summit', value: '/images/news/global-summit.svg' },
  { label: 'Markets Rally', value: '/images/news/markets-rally.svg' },
  { label: 'AI Chip', value: '/images/news/ai-chip.svg' },
  { label: 'Cricket Stadium', value: '/images/news/cricket-stadium.svg' },
  { label: 'Cinema Stage', value: '/images/news/cinema-stage.svg' },
]

export const EMPTY_NEWS_FORM = {
  title: '',
  summary: '',
  description: '',
  mainCategory: 'news',
  filterCategory: 'national',
  categoryLabel: 'India',
  imageUrl: '/images/news/supreme-court.svg',
  images: [],
  author: 'News Desk',
  language: 'en',
  state: 'Delhi',
  district: 'New Delhi',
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
  socialLinks: [],
  zoneId: 'auto',
  declared: false,
}

/**
 * Unified News Upload Form shared by Admin, User, and Reporter.
 * `mode`: 'admin' (direct publish/edit) | 'submission' (sent for admin approval).
 */
function SendNewsForm({
  mode = 'submission',
  reporter = {},
  initialValues = null,
  languages: propLanguages = null,
  zones = [],
  submitLabel,
  onSent,
  onSubmit = portalApi.submitNews,
  onUpload = portalApi.uploadMedia,
}) {
  const isAdmin = mode === 'admin'

  const buildEmpty = () => ({
    ...EMPTY_NEWS_FORM,
    language: isAdmin ? 'en' : getSavedLanguage(),
    state: reporter?.state || (isAdmin ? 'Delhi' : ''),
    district: reporter?.district || (isAdmin ? 'New Delhi' : ''),
    city: reporter?.city || reporter?.district || (isAdmin ? 'New Delhi' : ''),
  })

  const [form, setForm] = useState(() => (initialValues ? { ...buildEmpty(), ...initialValues } : buildEmpty()))
  const [placeQuery, setPlaceQuery] = useState('')
  const [placeResults, setPlaceResults] = useState([])
  const [searchingPlace, setSearchingPlace] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(0)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    if (initialValues) {
      setForm((prev) => ({ ...prev, ...initialValues }))
    }
  }, [initialValues])

  const languageOptions = propLanguages && propLanguages.length > 0 ? propLanguages : LANGUAGES
  const onUploadBusy = (started) => setUploading((n) => n + (started ? 1 : -1))

  const handlePlaceSearch = async () => {
    if (!placeQuery.trim()) return
    setSearchingPlace(true)
    try {
      const res = await newsApi.searchPlaces(placeQuery.trim())
      setPlaceResults(res.places || [])
    } catch (err) {
      setNotice({ text: err.message || 'Map lookup failed.', error: true })
    } finally {
      setSearchingPlace(false)
    }
  }

  const handleSelectPlace = (place) => {
    setForm((prev) => ({
      ...prev,
      city: place.city || prev.city,
      state: place.state || prev.state,
      district: prev.district || place.city || '',
      latitude: place.latitude ?? null,
      longitude: place.longitude ?? null,
    }))
    setPlaceResults([])
    setPlaceQuery(`${place.city}${place.state ? `, ${place.state}` : ''}`)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (uploading > 0) return

    if (!isAdmin) {
      if (!form.state || !form.district) {
        return setNotice({ text: 'Please select State and District.', error: true })
      }
      if (form.contentType === 'video' && !form.videoUrl) {
        return setNotice({ text: 'Video news needs a video.', error: true })
      }
      if (form.contentType === 'story' && form.images.length === 0 && !form.imageUrl) {
        return setNotice({ text: 'Photo story needs at least one photo.', error: true })
      }
      if (!form.declared) {
        return setNotice({ text: 'Please tick the confirmation box before sending.', error: true })
      }
    }

    setBusy(true)
    setNotice(null)
    try {
      const payload = {
        ...form,
        imageUrl: form.images[0] || (isAdmin ? form.imageUrl : ''),
        priority: form.isBreaking ? 'breaking' : 'normal',
      }
      await onSubmit(payload)
      if (!initialValues) setForm(buildEmpty())
      if (!isAdmin) {
        setNotice({ text: 'News sent! It will appear on the app after Admin approval.' })
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
      onSent?.()
    } catch (err) {
      setNotice({ text: err.message || 'Failed to submit news.', error: true })
    } finally {
      setBusy(false)
    }
  }

  const btnText = submitLabel || (isAdmin ? 'Publish Article' : 'Send to Admin')

  return (
    <form className="nuf-form" onSubmit={handleSubmit}>
      {notice && (
        <p className={`portal-msg ${notice.error ? 'is-error' : ''}`} role="status">
          {notice.text}
        </p>
      )}

      <label className="field">
        <span>Headline</span>
        <input
          type="text"
          required
          maxLength={200}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Enter news headline..."
        />
      </label>

      <label className="field">
        <span>
          Important line / highlight <small className="nf-hint">({form.summary.length}/300)</small>
        </span>
        <textarea
          rows="2"
          maxLength={300}
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
          placeholder="One key line of the news..."
        />
      </label>

      <label className="field">
        <span>Description / Story Body</span>
        <textarea
          rows="6"
          required
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Write the full article details..."
        />
      </label>

      <div className="nuf-field-row">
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

        {isAdmin && (
          <label className="field">
            <span>Badge Label</span>
            <input
              type="text"
              value={form.categoryLabel}
              onChange={(e) => setForm({ ...form, categoryLabel: e.target.value })}
              placeholder="India, State, Tech..."
            />
          </label>
        )}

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

      {/* Location (Map API State & City Lookup) */}
      <div className="nuf-map-box">
        <span className="nuf-map-title">Location (Map API State &amp; City Lookup)</span>
        <div className="nuf-map-search-row">
          <input
            type="text"
            value={placeQuery}
            onChange={(e) => setPlaceQuery(e.target.value)}
            placeholder="Search city or state on Map (e.g. Jaipur, Pune)..."
          />
          <button
            type="button"
            className="nuf-btn-secondary"
            onClick={handlePlaceSearch}
            disabled={searchingPlace}
          >
            {searchingPlace ? 'Searching...' : 'Find on Map'}
          </button>
        </div>

        {placeResults.length > 0 && (
          <ul className="nuf-place-results">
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

        <div className="nuf-field-row">
          <RegionSelect
            state={form.state}
            district={form.district}
            city={form.city}
            onChange={(region) => setForm((prev) => ({ ...prev, ...region }))}
          />
        </div>

        <div className="nuf-field-row">
          {isAdmin && (
            <label className="field">
              <span>Author</span>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                placeholder="News Desk"
              />
            </label>
          )}
          <label className="field">
            <span>Language</span>
            <select
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
            >
              {languageOptions.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} {l.nativeName ? `(${l.nativeName})` : ''}
                </option>
              ))}
            </select>
          </label>
          {isAdmin && (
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
          )}
        </div>
      </div>

      {/* Photo & Video */}
      <div className="nuf-map-box">
        <span className="nuf-map-title">Photo &amp; video</span>
        <div className="nf-media-grid is-photos">
          <div>
            <MultiPhotoPicker
              value={form.images}
              onChange={(images) => setForm((prev) => ({ ...prev, images }))}
              onUpload={onUpload}
              onBusy={onUploadBusy}
            />
            {isAdmin && form.images.length === 0 && (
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
            required={!isAdmin && form.contentType === 'video'}
            value={form.videoUrl}
            onChange={(url) => setForm((prev) => ({ ...prev, videoUrl: url, hasVideo: Boolean(url) }))}
            onUpload={onUpload}
            onBusy={onUploadBusy}
          />
        </div>
      </div>

      <SocialLinksField
        links={form.socialLinks}
        onChange={(socialLinks) => setForm((prev) => ({ ...prev, socialLinks }))}
      />

      {isAdmin ? (
        <div className="nuf-toggle-row">
          <label className="nuf-toggle-chip">
            <input
              type="checkbox"
              checked={form.isBreaking}
              onChange={(e) => setForm({ ...form, isBreaking: e.target.checked })}
            />
            Breaking News
          </label>
          <label className="nuf-toggle-chip">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
            />
            Featured
          </label>
          <label className="nuf-toggle-chip">
            <input
              type="checkbox"
              checked={form.isTopHeadline}
              onChange={(e) => setForm({ ...form, isTopHeadline: e.target.checked })}
            />
            Top Headline
          </label>
          <label className="nuf-toggle-chip">
            <input
              type="checkbox"
              checked={form.isTrending}
              onChange={(e) => setForm({ ...form, isTrending: e.target.checked })}
            />
            Trending
          </label>
          <label className="nuf-toggle-chip">
            <input
              type="checkbox"
              checked={form.hasVideo}
              onChange={(e) => setForm({ ...form, hasVideo: e.target.checked })}
            />
            Has Video
          </label>
        </div>
      ) : (
        <>
          <div className="nuf-toggle-row">
            <label className="nuf-toggle-chip">
              <input
                type="checkbox"
                checked={form.isBreaking}
                onChange={(e) => setForm({ ...form, isBreaking: e.target.checked })}
              />
              ⚡ Breaking News
            </label>
          </div>
          <label className="nuf-declare">
            <input
              type="checkbox"
              checked={form.declared}
              onChange={(e) => setForm({ ...form, declared: e.target.checked })}
            />
            <span>I confirm this news is true to my knowledge and I have the right to share these photos/videos.</span>
          </label>
        </>
      )}

      <button type="submit" className="nuf-btn-primary" disabled={busy || uploading > 0}>
        {busy ? 'Saving...' : uploading > 0 ? 'Uploading media...' : btnText}
      </button>
      {!isAdmin && <p className="nuf-note">Admin checks every news before it goes live on the app.</p>}
    </form>
  )
}

export default SendNewsForm
