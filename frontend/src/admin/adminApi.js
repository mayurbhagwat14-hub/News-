const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  })

  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error || `Request failed (${response.status})`)
  }

  return response.json()
}

export const adminApi = {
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
