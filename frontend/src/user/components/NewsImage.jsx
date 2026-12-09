import { useState } from 'react'
import fallbackLogo from '../../assets/splash-logo.jpg'
import { resolveMediaUrl } from '../services/newsApi'

/**
 * Renders a backend-provided news image with loading shimmer and branded fallback.
 */
function NewsImage({ src, alt, className = '', loading = 'lazy' }) {
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  const resolvedSrc = !failed && src ? resolveMediaUrl(src) : fallbackLogo

  return (
    <div className={`news-img-wrap ${loaded ? 'is-loaded' : ''} ${className}`}>
      {!loaded && <div className="news-img-placeholder" aria-hidden="true" />}
      <img
        src={resolvedSrc}
        alt={alt || 'News'}
        loading={loading}
        className={`news-img ${failed || !src ? 'is-fallback' : ''}`}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setFailed(true)
          setLoaded(true)
        }}
      />
    </div>
  )
}

export default NewsImage
