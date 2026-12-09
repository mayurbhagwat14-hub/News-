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
    const errorBody = await response.json().catch(() => ({}))
    const error = new Error(errorBody.error || `Request failed (${response.status})`)
    error.status = response.status
    throw error
  }

  return response.json()
}

export function resolveMediaUrl(url) {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `${API_BASE}${url}`
}

export const newsApi = {
  getCategories() {
    return request('/api/user/categories')
  },
  getHomeFeed({ category = 'news', filter = 'top-news', location = '' } = {}) {
    const params = new URLSearchParams({ category, filter })
    if (location) params.set('location', location)
    return request(`/api/user/home?${params.toString()}`)
  },
  getNewsList({ type, category, filter, q, page = 1, limit = 10 } = {}) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) })
    if (type) params.set('type', type)
    if (category) params.set('category', category)
    if (filter) params.set('filter', filter)
    if (q) params.set('q', q)
    return request(`/api/user/news?${params.toString()}`)
  },
  getArticle(id) {
    return request(`/api/user/news/${encodeURIComponent(id)}`)
  },
  getBookmarks() {
    return request('/api/user/bookmarks')
  },
  toggleBookmark(id) {
    return request(`/api/user/bookmarks/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
    })
  },
  getNotifications() {
    return request('/api/user/notifications')
  },
  markNotificationRead(id) {
    return request(`/api/user/notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST',
    })
  },
}
