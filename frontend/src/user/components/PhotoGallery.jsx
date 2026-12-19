import { useRef, useState } from 'react'
import NewsImage from './NewsImage'
import './PhotoGallery.css'

/** Swipeable photos of a story with a 1/5 counter and dots. One photo shows as a plain hero image. */
function PhotoGallery({ images, alt, className = '' }) {
  const track = useRef(null)
  const [index, setIndex] = useState(0)

  if (images.length <= 1) {
    return <NewsImage src={images[0]} alt={alt} className={className} loading="eager" />
  }

  const go = (i) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' })

  return (
    <div className={`pg ${className}`}>
      <div
        ref={track}
        className="pg-track"
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {images.map((src, i) => (
          <div key={`${src}-${i}`} className="pg-slide">
            <NewsImage src={src} alt={`${alt} – photo ${i + 1}`} loading={i === 0 ? 'eager' : 'lazy'} />
          </div>
        ))}
      </div>
      <span className="pg-count">{index + 1}/{images.length}</span>
      {index > 0 && (
        <button type="button" className="pg-nav is-prev" aria-label="Previous photo" onClick={() => go(index - 1)}>‹</button>
      )}
      {index < images.length - 1 && (
        <button type="button" className="pg-nav is-next" aria-label="Next photo" onClick={() => go(index + 1)}>›</button>
      )}
      <div className="pg-dots" aria-hidden="true">
        {images.map((src, i) => <i key={`${src}-${i}`} className={i === index ? 'is-active' : ''} />)}
      </div>
    </div>
  )
}

export default PhotoGallery
