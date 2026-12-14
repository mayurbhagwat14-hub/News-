import { useState } from 'react'
import RegionFields from '../user/components/RegionFields'
import { LANGUAGES, getSavedLanguage } from '../user/config/languages'
import { portalApi } from '../user/services/portalApi'

const CATEGORIES = [
  ['state', 'State'], ['national', 'National'], ['world', 'International'],
  ['politics', 'Political'], ['election', 'Election'], ['crime', 'Crime'],
  ['sports', 'Sports'], ['cricket', 'Cricket'], ['business', 'Business'],
  ['technology', 'Technology'], ['entertainment', 'Entertainment'],
]

/** News form shared by reporters and users. `onSubmit` defaults to the reporter API. */
function SendNewsForm({ reporter, onSent, onSubmit = portalApi.submitNews }) {
  const empty = () => ({
    title: '',
    description: '',
    contentType: 'article',
    filterCategory: 'state',
    language: getSavedLanguage(),
    state: reporter.state || '',
    district: reporter.district || '',
    imageUrl: '',
    videoUrl: '',
  })
  const [form, setForm] = useState(empty)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setNotice(null)
    try {
      await onSubmit(form)
      setForm(empty())
      setNotice({ text: 'News sent to admin for approval.' })
      onSent()
    } catch (err) {
      setNotice({ text: err.message, error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="portal-card portal-form" onSubmit={handleSubmit}>
      {notice && <p className={`portal-msg ${notice.error ? 'is-error' : ''}`}>{notice.text}</p>}
      <label className="portal-field">
        <span>News type</span>
        <select value={form.contentType} onChange={set('contentType')}>
          <option value="article">Article News</option>
          <option value="video">Video News</option>
          <option value="story">Story News</option>
        </select>
      </label>
      <label className="portal-field">
        <span>Category</span>
        <select value={form.filterCategory} onChange={set('filterCategory')}>
          {CATEGORIES.map(([id, label]) => (
            <option key={id} value={id}>{label}</option>
          ))}
        </select>
      </label>
      <label className="portal-field">
        <span>Language</span>
        <select value={form.language} onChange={set('language')}>
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>{l.name}</option>
          ))}
        </select>
      </label>
      <RegionFields
        state={form.state}
        district={form.district}
        onChange={(region) => setForm({ ...form, ...region })}
      />
      <label className="portal-field">
        <span>Headline</span>
        <input required maxLength={200} value={form.title} onChange={set('title')} />
      </label>
      <label className="portal-field">
        <span>News details</span>
        <textarea required rows="6" value={form.description} onChange={set('description')} />
      </label>
      <label className="portal-field">
        <span>Photo link (optional)</span>
        <input type="url" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://..." />
      </label>
      <label className="portal-field">
        <span>Video link {form.contentType !== 'video' && '(optional)'}</span>
        <input
          type="url"
          required={form.contentType === 'video'}
          value={form.videoUrl}
          onChange={set('videoUrl')}
          placeholder="https://..."
        />
      </label>
      <button type="submit" className="portal-btn" disabled={busy}>
        {busy ? 'Sending...' : 'Send to Admin'}
      </button>
    </form>
  )
}

export default SendNewsForm
