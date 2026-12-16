import { useState } from 'react'

export const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN')

const initialsOf = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

/** Gradient card with avatar, name, status, copyable ID and zone. */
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
          <h2>{reporter.name}</h2>
          <span className={`rp-badge is-${reporter.status}`}>{reporter.status}</span>
        </div>
      </div>
      <div className="rp-hero-meta">
        <button type="button" className="rp-chip" onClick={copyId} title="Copy Reporter ID">
          <small>ID</small> <strong>{reporter.id}</strong> <span aria-hidden="true">{copied ? '✓' : '⧉'}</span>
        </button>
        <span className="rp-chip">
          📍 <strong>{reporter.zoneName || 'Zone not set'}</strong>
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
        <span>👁 {item.views} views</span>
        <span>♥ {item.likes} likes</span>
      </div>
      {item.adminNote && <p className="sn-item-note">💬 Admin: {item.adminNote}</p>}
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
