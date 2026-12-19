import { useRef, useState } from 'react'
import './MediaPicker.css'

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

export default MediaPicker
