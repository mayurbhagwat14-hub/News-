import { useRef, useState } from 'react'
import RegionFields from '../user/components/RegionFields'
import { LANGUAGES, getSavedLanguage } from '../user/config/languages'
import { portalApi } from '../user/services/portalApi'

// Same ids as backend/src/shared/categories.js
const CATEGORIES = [
  { id: 'state', icon: '🏛️', label: 'State' },
  { id: 'local', icon: '🏘️', label: 'City / Local' },
  { id: 'national', icon: '🇮🇳', label: 'National' },
  { id: 'world', icon: '🌍', label: 'International' },
  { id: 'politics', icon: '🗳️', label: 'Political' },
  { id: 'election', icon: '✅', label: 'Election' },
  { id: 'crime', icon: '🚨', label: 'Crime' },
  { id: 'accident', icon: '🚑', label: 'Accident' },
  { id: 'business', icon: '💼', label: 'Business' },
  { id: 'agriculture', icon: '🌾', label: 'Agriculture' },
  { id: 'jobs', icon: '🎓', label: 'Jobs & Education' },
  { id: 'weather', icon: '🌦️', label: 'Weather' },
  { id: 'sports', icon: '🏅', label: 'Sports' },
  { id: 'cricket', icon: '🏏', label: 'Cricket' },
  { id: 'health', icon: '🩺', label: 'Health' },
  { id: 'lifestyle', icon: '🧘', label: 'Lifestyle' },
  { id: 'religion', icon: '🛕', label: 'Religion' },
  { id: 'entertainment', icon: '🎬', label: 'Entertainment' },
  { id: 'technology', icon: '💻', label: 'Technology' },
  { id: 'auto', icon: '🚗', label: 'Auto' },
]

const SOURCES = [
  ['eyewitness', 'I saw it myself'],
  ['official', 'Government / official'],
  ['police', 'Police'],
  ['hospital', 'Hospital / doctor'],
  ['press-release', 'Press release'],
  ['social-media', 'Social media'],
  ['other', 'Other'],
]

const SUMMARY_MAX = 300
// Local date (yyyy-mm-dd), not UTC.
const today = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

const TYPES = [
  { id: 'article', icon: '📰', label: 'Article', hint: 'Written news' },
  { id: 'video', icon: '🎬', label: 'Video', hint: 'With a video' },
  { id: 'story', icon: '📸', label: 'Story', hint: 'Photo story' },
]

const TITLE_MAX = 200

/**
 * Pick a photo/video from the gallery (uploaded straight away) or paste a link.
 * `value` is the final URL that goes into the news.
 */
function MediaPicker({ kind, label, required, value, onChange, onUpload, onBusy }) {
  const inputRef = useRef(null)
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const [showLink, setShowLink] = useState(false)
  const isImage = kind === 'image'
  const openGallery = () => inputRef.current?.click()

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const max = isImage ? 10 : 100
    if (file.size > max * 1024 * 1024) {
      setError(`${label} must be under ${max} MB`)
      return
    }
    setError('')
    setProgress(0)
    onBusy(true)
    try {
      const res = await onUpload(file, setProgress)
      onChange(res.url)
      setShowLink(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setProgress(null)
      onBusy(false)
    }
  }

  return (
    <div className="portal-field sn-media">
      <span>
        {label} {required ? <small className="sn-required">(required)</small> : <small>(optional)</small>}
      </span>
      <input ref={inputRef} type="file" accept={isImage ? 'image/*' : 'video/*'} hidden onChange={pick} />

      {progress !== null ? (
        <div className="sn-upload-progress">
          <div className="sn-upload-bar"><i style={{ width: `${progress}%` }} /></div>
          <small>Uploading {label.toLowerCase()}... {progress}%</small>
        </div>
      ) : value ? (
        <div className="sn-media-preview">
          {isImage ? (
            <img src={value} alt={`${label} preview`} />
          ) : /youtu\.?be/i.test(value) ? (
            <a className="sn-media-link" href={value} target="_blank" rel="noreferrer">▶️ {value}</a>
          ) : (
            <video src={value} controls preload="metadata" />
          )}
          <div className="sn-media-actions">
            <button type="button" onClick={openGallery}>🔄 Change</button>
            <button type="button" className="is-danger" onClick={() => onChange('')}>🗑️ Remove</button>
          </div>
        </div>
      ) : (
        <button type="button" className="sn-dropzone" onClick={openGallery}>
          <span aria-hidden="true">{isImage ? '🖼️' : '🎥'}</span>
          <strong>Choose {label.toLowerCase()} from gallery</strong>
          <small>{isImage ? 'JPG, PNG, WEBP • up to 10 MB' : 'MP4, MOV, WEBM • up to 100 MB'}</small>
        </button>
      )}

      {!value && progress === null &&
        (showLink ? (
          <input
            type="url"
            autoFocus
            placeholder={isImage ? 'Paste photo link https://...' : 'Paste YouTube or video link'}
            onBlur={(e) => e.target.value.trim() && onChange(e.target.value.trim())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                e.currentTarget.blur()
              }
            }}
          />
        ) : (
          <button type="button" className="sn-link-toggle" onClick={() => setShowLink(true)}>
            🔗 or paste a link instead
          </button>
        ))}
      {error && <small className="sn-media-error">{error}</small>}
    </div>
  )
}

/** News form shared by reporters and users. `onSubmit` / `onUpload` default to the reporter API. */
function SendNewsForm({ reporter, onSent, onSubmit = portalApi.submitNews, onUpload = portalApi.uploadMedia }) {
  const empty = () => ({
    contentType: 'article',
    priority: 'normal',
    filterCategory: 'state',
    language: getSavedLanguage(),
    state: reporter.state || '',
    district: reporter.district || '',
    place: '',
    locality: '',
    pincode: '',
    eventDate: today(),
    eventTime: '',
    title: '',
    summary: '',
    description: '',
    tags: '',
    source: 'eyewitness',
    sourceName: '',
    imageUrl: '',
    imageCaption: '',
    videoUrl: '',
    declared: false,
  })
  const [form, setForm] = useState(empty)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(0)
  const [notice, setNotice] = useState(null)
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const setField = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))
  const trackUpload = (started) => setUploading((n) => n + (started ? 1 : -1))
  const isVideo = form.contentType === 'video'
  const words = form.description.trim() ? form.description.trim().split(/\s+/).length : 0
  const tagList = form.tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean)

  const fail = (text) => {
    setNotice({ text, error: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (uploading) return
    if (!form.state || !form.district) return fail('Please select the state and district where it happened.')
    if (form.pincode && !/^\d{6}$/.test(form.pincode)) return fail('Pincode must be 6 digits.')
    if (words < 20) return fail('News details are too short. Write at least 20 words.')
    if (isVideo && !form.videoUrl) return fail('Video news needs a video. Pick one from your gallery or paste a link.')
    if (form.contentType === 'story' && !form.imageUrl) return fail('Photo story needs a photo.')
    if (!form.declared) return fail('Please tick the confirmation box at the end.')

    setBusy(true)
    setNotice(null)
    try {
      await onSubmit({ ...form, tags: tagList })
      setForm(empty())
      setNotice({ text: '✅ News sent! Admin will review it soon.' })
      window.scrollTo({ top: 0, behavior: 'smooth' })
      onSent()
    } catch (err) {
      fail(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="sn-form" onSubmit={handleSubmit}>
      {notice && <p className={`portal-msg ${notice.error ? 'is-error' : ''}`}>{notice.text}</p>}

      <section className="sn-section">
        <h3 className="sn-section-title"><span>1</span> What kind of news?</h3>
        <div className="sn-types" role="radiogroup" aria-label="News type">
          {TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={form.contentType === t.id}
              className={`sn-type ${form.contentType === t.id ? 'is-active' : ''}`}
              onClick={() => setField('contentType')(t.id)}
            >
              <span className="sn-type-icon" aria-hidden="true">{t.icon}</span>
              <strong>{t.label}</strong>
              <small>{t.hint}</small>
            </button>
          ))}
        </div>
        <label className={`sn-breaking ${form.priority === 'breaking' ? 'is-on' : ''}`}>
          <input
            type="checkbox"
            checked={form.priority === 'breaking'}
            onChange={(e) => setField('priority')(e.target.checked ? 'breaking' : 'normal')}
          />
          <span aria-hidden="true">⚡</span>
          <div>
            <strong>Breaking news</strong>
            <small>Urgent, happening right now. Admin may send it as an alert.</small>
          </div>
        </label>
      </section>

      <section className="sn-section">
        <h3 className="sn-section-title"><span>2</span> Category</h3>
        <div className="sn-cats" role="radiogroup" aria-label="Category">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={form.filterCategory === c.id}
              className={`sn-cat ${form.filterCategory === c.id ? 'is-active' : ''}`}
              onClick={() => setField('filterCategory')(c.id)}
            >
              <span aria-hidden="true">{c.icon}</span>
              {c.label}
            </button>
          ))}
        </div>
        <label className="portal-field">
          <span>Language of the news</span>
          <select value={form.language} onChange={set('language')}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.name}</option>
            ))}
          </select>
        </label>
      </section>

      <section className="sn-section">
        <h3 className="sn-section-title"><span>3</span> Where &amp; when?</h3>
        <div className="sn-grid">
          <RegionFields
            state={form.state}
            district={form.district}
            onChange={(region) => setForm((f) => ({ ...f, ...region }))}
          />
        </div>
        <div className="sn-grid">
          <label className="portal-field">
            <span>City / Town / Village</span>
            <input value={form.place} onChange={set('place')} maxLength={80} placeholder="e.g. Mhow" />
          </label>
          <label className="portal-field">
            <span>Pincode <small>(optional)</small></span>
            <input
              value={form.pincode}
              onChange={(e) => setField('pincode')(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              placeholder="452001"
            />
          </label>
        </div>
        <label className="portal-field">
          <span>Area / Landmark <small>(optional)</small></span>
          <input value={form.locality} onChange={set('locality')} maxLength={120} placeholder="e.g. Near bus stand, MG Road" />
        </label>
        <div className="sn-grid">
          <label className="portal-field">
            <span>Date</span>
            <input type="date" value={form.eventDate} max={today()} onChange={set('eventDate')} />
          </label>
          <label className="portal-field">
            <span>Time <small>(optional)</small></span>
            <input type="time" value={form.eventTime} onChange={set('eventTime')} />
          </label>
        </div>
      </section>

      <section className="sn-section">
        <h3 className="sn-section-title"><span>4</span> Tell the story</h3>
        <label className="portal-field">
          <span className="sn-label-row">
            Headline <em>{form.title.length}/{TITLE_MAX}</em>
          </span>
          <input
            required
            maxLength={TITLE_MAX}
            value={form.title}
            onChange={set('title')}
            placeholder="e.g. Heavy rain floods main market road"
          />
        </label>
        <label className="portal-field">
          <span className="sn-label-row">
            Short summary <em>{form.summary.length}/{SUMMARY_MAX}</em>
          </span>
          <textarea
            rows="2"
            className="sn-short"
            maxLength={SUMMARY_MAX}
            value={form.summary}
            onChange={set('summary')}
            placeholder="One or two lines readers see first"
          />
        </label>
        <label className="portal-field">
          <span className="sn-label-row">
            Full news details <em className={words < 20 ? 'sn-warn' : ''}>{words} words {words < 20 && '(min 20)'}</em>
          </span>
          <textarea
            required
            rows="7"
            value={form.description}
            onChange={set('description')}
            placeholder={'What happened?\nWhen and where exactly?\nWho was involved? Any injuries or damage?\nWhat did officials or witnesses say?'}
          />
        </label>
        <label className="portal-field">
          <span>Tags <small>(comma separated, optional)</small></span>
          <input value={form.tags} onChange={set('tags')} placeholder="rain, traffic, indore" />
        </label>
        {tagList.length > 0 && (
          <div className="sn-tags">
            {tagList.slice(0, 8).map((t) => <span key={t}>#{t}</span>)}
          </div>
        )}
      </section>

      <section className="sn-section">
        <h3 className="sn-section-title"><span>5</span> Source of information</h3>
        <div className="sn-grid">
          <label className="portal-field">
            <span>How do you know?</span>
            <select value={form.source} onChange={set('source')}>
              {SOURCES.map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
          </label>
          <label className="portal-field">
            <span>Name <small>(optional)</small></span>
            <input value={form.sourceName} onChange={set('sourceName')} maxLength={100} placeholder="e.g. SP Indore" />
          </label>
        </div>
      </section>

      <section className="sn-section">
        <h3 className="sn-section-title"><span>6</span> Photo &amp; video</h3>
        <MediaPicker
          kind="image"
          label="Photo"
          required={form.contentType === 'story'}
          value={form.imageUrl}
          onChange={setField('imageUrl')}
          onUpload={onUpload}
          onBusy={trackUpload}
        />
        {form.imageUrl && (
          <label className="portal-field">
            <span>Photo caption <small>(optional)</small></span>
            <input value={form.imageCaption} onChange={set('imageCaption')} maxLength={200} placeholder="What is in the photo?" />
          </label>
        )}
        <MediaPicker
          kind="video"
          label="Video"
          required={isVideo}
          value={form.videoUrl}
          onChange={setField('videoUrl')}
          onUpload={onUpload}
          onBusy={trackUpload}
        />
      </section>

      <label className="sn-declare">
        <input type="checkbox" checked={form.declared} onChange={(e) => setField('declared')(e.target.checked)} />
        <span>I confirm this news is true to my knowledge and I have the right to share these photos/videos.</span>
      </label>

      <div className="sn-submit">
        <button type="submit" className="portal-btn" disabled={busy || uploading > 0}>
          {busy ? 'Sending...' : uploading ? 'Uploading...' : 'Send to Admin  ➜'}
        </button>
        <p>Admin checks every news before it goes live.</p>
      </div>
    </form>
  )
}

export default SendNewsForm
