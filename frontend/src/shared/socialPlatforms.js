// Social media a news can link to (admin news form + story page buttons).
export const SOCIAL_PLATFORMS = [
  { id: 'facebook', label: 'Facebook', icon: 'f', color: '#1877f2', placeholder: 'https://facebook.com/...' },
  { id: 'instagram', label: 'Instagram', icon: '◎', color: '#d62976', placeholder: 'https://instagram.com/p/...' },
  { id: 'youtube', label: 'YouTube', icon: '▶', color: '#ff0000', placeholder: 'https://youtube.com/watch?v=...' },
  { id: 'x', label: 'X (Twitter)', icon: '𝕏', color: '#000000', placeholder: 'https://x.com/.../status/...' },
  { id: 'whatsapp', label: 'WhatsApp', icon: '✆', color: '#25d366', placeholder: 'https://whatsapp.com/channel/...' },
  { id: 'telegram', label: 'Telegram', icon: '✈', color: '#229ed9', placeholder: 'https://t.me/...' },
  { id: 'website', label: 'Website', icon: '🔗', color: '#0645d8', placeholder: 'https://...' },
]

export const platformOf = (id) => SOCIAL_PLATFORMS.find((p) => p.id === id) || SOCIAL_PLATFORMS.at(-1)
