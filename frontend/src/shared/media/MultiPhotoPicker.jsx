import { useRef, useState } from 'react'
import './MediaPicker.css'

const MAX_MB = 10
const isImage = (file) => file.type.startsWith('image/')

/**
 * Several photos for one news, shown as a grid of tiles.
 * Add: pick many at once from the gallery, drag files onto the box, or paste a link.
 * Arrange: drag a tile to a new place, ★ makes it the cover, ✕ removes it.
 * `value` is the list of photo URLs; the first one is the cover shown in the news feed.
 */
function MultiPhotoPicker({ value, onChange, onUpload, onBusy, max = 10 }) {
  const inputRef = useRef(null)
  const [queue, setQueue] = useState([]) // photos being uploaded: [{ key, preview, progress }]
  const [error, setError] = useState('')
  const [link, setLink] = useState('')
  const [dropping, setDropping] = useState(false)
  const [dragFrom, setDragFrom] = useState(null)
  const uploading = queue.length > 0
  const room = max - value.length

  const uploadFiles = async (fileList) => {
    const files = [...fileList]
    if (!files.length || uploading) return
    const images = files.filter(isImage)
    const tooBig = images.filter((f) => f.size > MAX_MB * 1024 * 1024)
    const fitting = images.filter((f) => f.size <= MAX_MB * 1024 * 1024)
    const accepted = fitting.slice(0, Math.max(room, 0))
    setError(
      [
        files.length > images.length && `${files.length - images.length} file(s) skipped: only photos are allowed here`,
        tooBig.length > 0 && `${tooBig.length} photo(s) skipped: each must be under ${MAX_MB} MB`,
        fitting.length > accepted.length && `Only ${max} photos per news: ${fitting.length - accepted.length} skipped`,
      ]
        .filter(Boolean)
        .join('. '),
    )
    if (!accepted.length) return

    const items = accepted.map((file, i) => ({
      key: `${Date.now()}-${i}`,
      preview: URL.createObjectURL(file),
      progress: 0,
    }))
    setQueue(items)
    onBusy(true)
    let list = value // tile controls are disabled while uploading, so this stays current
    const failed = []
    for (const [i, file] of accepted.entries()) {
      try {
        const res = await onUpload(file, (p) =>
          setQueue((q) => q.map((item) => (item.key === items[i].key ? { ...item, progress: p } : item))),
        )
        list = [...list, res.url]
        onChange(list)
      } catch (err) {
        failed.push(`${file.name}: ${err.message}`)
      }
      setQueue((q) => q.filter((item) => item.key !== items[i].key))
      URL.revokeObjectURL(items[i].preview)
    }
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
    if (from === to) return
    const next = [...value]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  // Files dragged from the computer onto the box (not tiles being rearranged).
  const fileDrag = (e) => [...(e.dataTransfer?.types || [])].includes('Files')
  const dropHandlers = {
    onDragOver: (e) => {
      if (!fileDrag(e) || room <= 0) return
      e.preventDefault()
      setDropping(true)
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setDropping(false)
    },
    onDrop: (e) => {
      if (!fileDrag(e)) return
      e.preventDefault()
      setDropping(false)
      uploadFiles(e.dataTransfer.files)
    },
  }

  return (
    <div className={`sn-media mp-box${dropping ? ' is-dropping' : ''}`} {...dropHandlers}>
      <span>
        Photos <small>({value.length}/{max})</small>
      </span>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          uploadFiles(e.target.files)
          e.target.value = ''
        }}
      />

      <div className="mp-grid">
        {value.map((url, i) => (
          <figure
            key={`${url}-${i}`}
            className={`mp-item${i === 0 ? ' is-cover' : ''}${dragFrom === i ? ' is-dragging' : ''}`}
            draggable={!uploading}
            onDragStart={(e) => {
              setDragFrom(i)
              e.dataTransfer.effectAllowed = 'move'
            }}
            onDragOver={(e) => dragFrom !== null && e.preventDefault()}
            onDrop={(e) => {
              if (dragFrom === null) return
              e.preventDefault()
              e.stopPropagation()
              move(dragFrom, i)
              setDragFrom(null)
            }}
            onDragEnd={() => setDragFrom(null)}
          >
            <img src={url} alt={`Photo ${i + 1}`} loading="lazy" draggable={false} />
            <span className="mp-num">{i === 0 ? 'Cover' : i + 1}</span>
            {!uploading && (
              <div className="mp-actions">
                {i > 0 && <button type="button" title="Make cover" onClick={() => move(i, 0)}>★</button>}
                <button type="button" className="is-danger" title="Remove" onClick={() => onChange(value.filter((_, j) => j !== i))}>✕</button>
              </div>
            )}
          </figure>
        ))}

        {queue.map((q) => (
          <figure key={q.key} className="mp-item mp-uploading">
            <img src={q.preview} alt="" />
            <div className="mp-progress">
              <div className="sn-upload-bar"><i style={{ width: `${q.progress}%` }} /></div>
              <small>{q.progress}%</small>
            </div>
          </figure>
        ))}

        {room - queue.length > 0 && (
          <button type="button" className="mp-add" disabled={uploading} onClick={() => inputRef.current?.click()}>
            <b aria-hidden="true">＋</b>
            <span>{value.length ? 'Add more' : 'Add photos'}</span>
            <small>{room - queue.length} left</small>
          </button>
        )}
      </div>

      <small className="mp-help">
        {uploading
          ? `Uploading ${queue.length} photo(s)... please wait`
          : value.length > 1
            ? 'Drag a photo to change the order • ★ makes it the cover • the first photo shows in the news feed'
            : `Select several photos at once, or drag them here from your computer • JPG, PNG, WEBP • up to ${MAX_MB} MB each`}
      </small>

      {room > 0 && !uploading && (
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
