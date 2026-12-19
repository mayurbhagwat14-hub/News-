import { useState } from 'react'
import { engagementApi } from '../services/engagementApi'
import './engagement.css'
import { storyLink } from './shareNews'

const TARGETS = [
  { id: 'whatsapp', label: 'WhatsApp', icon: '✆', color: '#25d366', href: (url, t) => `https://wa.me/?text=${encodeURIComponent(`${t}\n${url}`)}` },
  { id: 'facebook', label: 'Facebook', icon: 'f', color: '#1877f2', href: (url) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  { id: 'x', label: 'X', icon: '𝕏', color: '#000', href: (url, t) => `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(t)}` },
  { id: 'telegram', label: 'Telegram', icon: '✈', color: '#229ed9', href: (url, t) => `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(t)}` },
]

function ShareSheet({ article, onClose, onShared }) {
  const [copied, setCopied] = useState(false)
  const url = storyLink(article.id)

  const record = (channel) =>
    engagementApi
      .share(article.id, channel)
      .then((res) => onShared(res.shares))
      .catch(() => {})

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      record('copy')
    } catch {
      window.prompt('Copy this link', url)
    }
  }

  return (
    <div className="eg-backdrop" onClick={onClose}>
      <section className="eg-sheet" role="dialog" aria-modal="true" aria-label="Share" onClick={(e) => e.stopPropagation()}>
        <span className="eg-grabber" aria-hidden="true" />
        <header className="eg-sheet-head">
          <h3>Share</h3>
          <button type="button" onClick={onClose} aria-label="Close">✕</button>
        </header>
        <div className="sh-grid">
          {TARGETS.map((t) => (
            <a
              key={t.id}
              href={t.href(url, article.title)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => record(t.id)}
            >
              <span style={{ background: t.color }} aria-hidden="true">{t.icon}</span>
              {t.label}
            </a>
          ))}
          <button type="button" onClick={copy}>
            <span style={{ background: '#5b6d8c' }} aria-hidden="true">{copied ? '✓' : '🔗'}</span>
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      </section>
    </div>
  )
}

export default ShareSheet
