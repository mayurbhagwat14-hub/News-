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
  getLanguages() {
    return request('/api/user/languages')
  },
  getLocations() {
    return request('/api/user/locations')
  },
  reverseGeocode(lat, lon) {
    return request(`/api/user/geo/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`)
  },
  detectIpLocation() {
    return request('/api/user/geo/ip')
  },
  searchPlaces(q) {
    return request(`/api/user/geo/search?q=${encodeURIComponent(q)}`)
  },
  getHomeFeed({ category = 'news', filter = 'top-news', state = '', district = '', location = '', language = 'all', zoneId = '' } = {}) {
    const params = new URLSearchParams({ category, filter })
    if (zoneId) params.set('zoneId', zoneId)
    if (state && state !== 'all') params.set('state', state)
    if (district && district !== 'all') params.set('district', district)
    if (location) params.set('location', location)
    if (language && language !== 'all') params.set('language', language)
    return request(`/api/user/home?${params.toString()}`)
  },
  getNewsList({ type, category, filter, state, city, q, page = 1, limit = 10 } = {}) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) })
    if (type) params.set('type', type)
    if (category) params.set('category', category)
    if (filter) params.set('filter', filter)
    if (state && state !== 'all') params.set('state', state)
    if (city && city !== 'all') params.set('city', city)
    if (q) params.set('q', q)
    return request(`/api/user/news?${params.toString()}`)
  },
  getArticle(id) {
    // Tokens (when logged in) let the server skip the uploader's own views when paying view earnings.
    const userToken = localStorage.getItem('news.userToken')
    const reporterToken = localStorage.getItem('news.reporterToken')
    return request(`/api/user/news/${encodeURIComponent(id)}`, {
      headers: {
        ...(userToken && { Authorization: `Bearer ${userToken}` }),
        ...(reporterToken && { 'X-Reporter-Token': reporterToken }),
      },
    })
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
