import { useRef, useState } from 'react'
import './MediaPicker.css'

const MAX_MB = 10

/**
 * Several photos from the gallery (picked together, uploaded one by one) or pasted links.
 * `value` is the list of photo URLs; the first one is the cover shown in the news feed.
 */
function MultiPhotoPicker({ value, onChange, onUpload, onBusy, max = 10 }) {
  const inputRef = useRef(null)
  const [queue, setQueue] = useState([]) // [{ name, progress }]
  const [error, setError] = useState('')
  const [link, setLink] = useState('')
  const room = max - value.length - queue.length

  const pick = async (e) => {
    const files = [...(e.target.files || [])]
    e.target.value = ''
    if (!files.length) return
    const tooBig = files.filter((f) => f.size > MAX_MB * 1024 * 1024)
    const accepted = files.filter((f) => f.size <= MAX_MB * 1024 * 1024).slice(0, Math.max(room, 0))
    const skipped = files.length - tooBig.length - accepted.length
    setError(
      [
        tooBig.length && `${tooBig.length} photo(s) skipped: each must be under ${MAX_MB} MB`,
        skipped > 0 && `${skipped} photo(s) skipped: at most ${max} photos per news`,
      ]
        .filter(Boolean)
        .join('. '),
    )
    if (!accepted.length) return

    setQueue(accepted.map((f) => ({ name: f.name, progress: 0 })))
    onBusy(true)
    const failed = []
    // Photo controls are hidden while uploading, so `list` stays the current value.
    let list = value
    for (const [i, file] of accepted.entries()) {
      try {
        const res = await onUpload(file, (p) =>
          setQueue((q) => q.map((item, j) => (j === i ? { ...item, progress: p } : item))),
        )
        list = [...list, res.url]
        onChange(list)
      } catch (err) {
        failed.push(`${file.name}: ${err.message}`)
      }
      setQueue((q) => q.map((item, j) => (j === i ? { ...item, done: true } : item)))
    }
    setQueue([])
    onBusy(false)
    if (failed.length) setError((prev) => [prev, ...failed].filter(Boolean).join('. '))
  }

  const addLink = () => {
    const url = link.trim()
    if (!url) return
    if (!/^https?:\/\/\S+$/i.test(url)) return setError('Photo link must start with http:// or https://')
    if (room <= 0) return setError(`At most ${max} photos per news`)
    setError('')
    onChange([...value, url])
    setLink('')
  }

  const move = (from, to) => {
    const next = [...value]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  return (
    <div className="sn-media">
      <span>
        Photos <small>({value.length}/{max}) • first photo is the cover</small>
      </span>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={pick} />

      {(value.length > 0 || queue.length > 0) && (
        <div className="mp-grid">
          {value.map((url, i) => (
            <figure key={`${url}-${i}`} className={`mp-item${i === 0 ? ' is-cover' : ''}`}>
              <img src={url} alt={`Photo ${i + 1}`} loading="lazy" />
              {i === 0 && <span className="mp-cover">Cover</span>}
              {queue.length === 0 && <div className="mp-actions">
                {i > 0 && (
                  <button type="button" title="Make cover" onClick={() => move(i, 0)}>★</button>
                )}
                {i > 0 && (
                  <button type="button" title="Move left" onClick={() => move(i, i - 1)}>‹</button>
                )}
                {i < value.length - 1 && (
                  <button type="button" title="Move right" onClick={() => move(i, i + 1)}>›</button>
                )}
                <button
                  type="button"
                  className="is-danger"
                  title="Remove"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                >
                  ✕
                </button>
              </div>}
            </figure>
          ))}
          {queue
            .filter((q) => !q.done)
            .map((q, i) => (
              <div key={`${q.name}-${i}`} className="mp-item mp-uploading">
                <div className="sn-upload-bar"><i style={{ width: `${q.progress}%` }} /></div>
                <small>{q.progress}%</small>
              </div>
            ))}
        </div>
      )}

      {room > 0 && queue.length === 0 && (
        <button type="button" className="sn-dropzone" onClick={() => inputRef.current?.click()}>
          <span aria-hidden="true">🖼️</span>
          <strong>{value.length ? 'Add more photos from gallery' : 'Choose photos from gallery'}</strong>
          <small>Select several at once • JPG, PNG, WEBP • up to {MAX_MB} MB each</small>
        </button>
      )}

      {room > 0 && queue.length === 0 && (
        <div className="mp-link">
          <input
            type="url"
            value={link}
            placeholder="or paste a photo link https://..."
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                addLink()
              }
            }}
          />
          <button type="button" onClick={addLink}>Add</button>
        </div>
      )}
      {error && <small className="sn-media-error">{error}</small>}
    </div>
  )
}

export default MultiPhotoPicker
