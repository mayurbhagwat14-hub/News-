import { uploadMedia } from '../shared/uploadMedia'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

const TOKEN_KEY = 'news.adminToken'
const EMAIL_KEY = 'news.adminEmail'

// sessionStorage: the admin is logged out when the browser tab is closed.
export const adminSession = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  email: () => sessionStorage.getItem(EMAIL_KEY) || '',
  set(token, email) {
    sessionStorage.setItem(TOKEN_KEY, token)
    sessionStorage.setItem(EMAIL_KEY, email)
  },
  clear() {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(EMAIL_KEY)
    window.dispatchEvent(new Event('admin-logout'))
  },
}

async function request(path, options = {}) {
  const token = adminSession.get()
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    if (response.status === 401 && token) adminSession.clear()
    throw new Error(body.error || `Request failed (${response.status})`)
  }

  return response.json()
}

export const adminApi = {
  login(email, password) {
    return request('/api/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) })
  },
  getNewsroom() {
    return request('/api/admin/newsroom')
  },
  setReporterStatus(id, status) {
    return adminApi.setPersonStatus('reporters', id, status)
  },

  // ----- Zones (polygons drawn on Google Maps) -----
  getZones() {
    return request('/api/admin/zones')
  },
  getZone(id) {
    return request(`/api/admin/zones/${encodeURIComponent(id)}`)
  },
  saveZone(id, payload) {
    return request(id ? `/api/admin/zones/${encodeURIComponent(id)}` : '/api/admin/zones', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    })
  },
  setZoneActive(id, isActive) {
    return request(`/api/admin/zones/${encodeURIComponent(id)}/active`, {
      method: 'PUT',
      body: JSON.stringify({ isActive }),
    })
  },
  deleteZone(id) {
    return request(`/api/admin/zones/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },

  // ----- Users and reporters (kind = 'users' | 'reporters') -----
  getUsers() {
    return request('/api/admin/users')
  },
  getPerson(kind, id) {
    return request(`/api/admin/people/${kind}/${encodeURIComponent(id)}`)
  },
  reviewKyc(kind, id, action, note = '') {
    return request(`/api/admin/people/${kind}/${encodeURIComponent(id)}/kyc`, {
      method: 'PUT',
      body: JSON.stringify({ action, note }),
    })
  },
  setPersonStatus(kind, id, status) {
    return request(`/api/admin/people/${kind}/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    })
  },
  setPersonZone(kind, id, zoneId) {
    return request(`/api/admin/people/${kind}/${encodeURIComponent(id)}/zone`, {
      method: 'PUT',
      body: JSON.stringify({ zoneId }),
    })
  },
  /** KYC documents need the admin token, so they are fetched as a blob URL. */
  async getKycFileUrl(name) {
    const response = await fetch(`${API_BASE}/api/admin/kyc-files/${encodeURIComponent(name)}`, {
      headers: { Authorization: `Bearer ${adminSession.get()}` },
    })
    if (!response.ok) throw new Error('Document not found')
    return URL.createObjectURL(await response.blob())
  },
  reviewSubmission(id, action, note = '') {
    return request(`/api/admin/submissions/${encodeURIComponent(id)}/review`, {
      method: 'PUT',
      body: JSON.stringify({ action, note }),
    })
  },
  getProfileRequests(status = 'pending') {
    const qs = status ? `?status=${encodeURIComponent(status)}` : ''
    return request(`/api/admin/profile-requests${qs}`)
  },
  reviewProfileRequest(id, action, note = '') {
    return request(`/api/admin/profile-requests/${encodeURIComponent(id)}/review`, {
      method: 'PUT',
      body: JSON.stringify({ action, note }),
    })
  },

  // ----- Wallet: earning rates, withdrawal requests, balances (type = 'user' | 'reporter') -----
  getWalletSettings() {
    return request('/api/admin/wallet/settings')
  },
  saveWalletSettings(settings) {
    return request('/api/admin/wallet/settings', { method: 'PUT', body: JSON.stringify(settings) })
  },
  getWithdrawals(status = '') {
    return request(`/api/admin/wallet/withdrawals${status ? `?status=${status}` : ''}`)
  },
  reviewWithdrawal(id, payload) {
    return request(`/api/admin/wallet/withdrawals/${encodeURIComponent(id)}/review`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
  getWalletAccounts() {
    return request('/api/admin/wallet/accounts')
  },
  getWalletAccount(type, id) {
    return request(`/api/admin/wallet/accounts/${type}/${encodeURIComponent(id)}`)
  },
  adjustWallet(type, id, amount, note) {
    return request(`/api/admin/wallet/accounts/${type}/${encodeURIComponent(id)}/adjust`, {
      method: 'POST',
      body: JSON.stringify({ amount, note }),
    })
  },
  addEpaper(payload) {
    return request('/api/admin/epapers', { method: 'POST', body: JSON.stringify(payload) })
  },
  deleteEpaper(id) {
    return request(`/api/admin/epapers/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },
  getStats() {
    return request('/api/admin/stats')
  },
  getLanguages() {
    return request('/api/admin/languages')
  },
  toggleLanguage(code, enabled) {
    return request(`/api/admin/languages/${encodeURIComponent(code)}/toggle`, {
      method: 'PUT',
      body: JSON.stringify({ enabled }),
    })
  },
  getArticles({ category = 'all', q = '', zoneId = 'all' } = {}) {
    const params = new URLSearchParams()
    if (category && category !== 'all') params.set('category', category)
    if (zoneId && zoneId !== 'all') params.set('zoneId', zoneId)
    if (q) params.set('q', q)
    const qs = params.toString()
    return request(`/api/admin/articles${qs ? `?${qs}` : ''}`)
  },
  createArticle(payload) {
    return request('/api/admin/articles', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  updateArticle(id, payload) {
    return request(`/api/admin/articles/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })
  },
  deleteArticle(id) {
    return request(`/api/admin/articles/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  },
  broadcastNotification(payload) {
    return request('/api/admin/notifications', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  getComments({ articleId = '', q = '' } = {}) {
    const params = new URLSearchParams()
    if (articleId) params.set('articleId', articleId)
    if (q) params.set('q', q)
    return request(`/api/admin/comments?${params}`)
  },
  deleteComment(id) {
    return request(`/api/admin/comments/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },
  /** Photo / video from the gallery for a news; resolves to { url, kind }. */
  uploadMedia(file, onProgress) {
    return uploadMedia('/api/admin/uploads', adminSession.get(), file, onProgress)
  },
  searchPlaces(q) {
    return request(`/api/user/geo/search?q=${encodeURIComponent(q)}`)
  },
}
