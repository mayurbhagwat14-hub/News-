import { useState } from 'react'

export const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN')

const initialsOf = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

/** Clean white reporter profile card with avatar, status badge, copyable ID and zone. */
export function ReporterHero({ reporter, greeting, children }) {
  const [copied, setCopied] = useState(false)
  const copyId = () => {
    navigator.clipboard?.writeText(reporter.id).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  return (
    <section className="rp-hero">
      <div className="rp-hero-top">
        <div className="rp-avatar" aria-hidden="true">{initialsOf(reporter.name) || '?'}</div>
        <div className="rp-hero-name">
          {greeting && <small>{greeting}</small>}
          <div className="rp-hero-head-row">
            <h2>{reporter.name}</h2>
            <span className={`rp-badge is-${reporter.status}`}>{reporter.status}</span>
          </div>
        </div>
      </div>
      <div className="rp-hero-meta">
        <button type="button" className="rp-chip" onClick={copyId} title="Copy Reporter ID">
          <small>ID</small> <strong>{reporter.id}</strong>
          <i className={`fi ${copied ? 'fi-rr-check' : 'fi-rr-copy'}`} style={{ fontSize: 12, lineHeight: 1 }} aria-hidden="true" />
        </button>
        <span className="rp-chip">
          <i className="fi fi-rr-marker" style={{ fontSize: 12, lineHeight: 1 }} aria-hidden="true" />
          <strong>{reporter.zoneName || 'Zone not set'}</strong>
        </span>
      </div>
      {children}
    </section>
  )
}

export function NewsItem({ item }) {
  return (
    <div className="sn-item">
      <div className="sn-item-top">
        <span className={`sn-pill is-${item.status}`}>{item.status}</span>
        <time>{formatDate(item.createdAt)}</time>
      </div>
      <h2>{item.title}</h2>
      <div className="rp-item-meta">
        <span><i className="fi fi-rr-eye" /> {item.views} views</span>
        <span><i className="fi fi-rr-heart" /> {item.likes} likes</span>
      </div>
      {item.adminNote && <p className="sn-item-note">Admin note: {item.adminNote}</p>}
    </div>
  )
}

export function EmptyState({ icon, title, text, children }) {
  return (
    <div className="sn-empty">
      <span aria-hidden="true">{icon}</span>
      <strong>{title}</strong>
      <p>{text}</p>
      {children}
    </div>
  )
}
