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
    return request(`/api/admin/reporters/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    })
  },
  reviewSubmission(id, action) {
    return request(`/api/admin/submissions/${encodeURIComponent(id)}/review`, {
      method: 'PUT',
      body: JSON.stringify({ action }),
    })
  },
  addPayment(payload) {
    return request('/api/admin/payments', { method: 'POST', body: JSON.stringify(payload) })
  },
  markPaymentPaid(id) {
    return request(`/api/admin/payments/${encodeURIComponent(id)}/paid`, { method: 'PUT' })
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
  getArticles({ category = 'all', q = '' } = {}) {
    const params = new URLSearchParams()
    if (category && category !== 'all') params.set('category', category)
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
  searchPlaces(q) {
    return request(`/api/user/geo/search?q=${encodeURIComponent(q)}`)
  },
}
