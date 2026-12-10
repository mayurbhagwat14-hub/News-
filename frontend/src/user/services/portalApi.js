const API_BASE = import.meta.env.VITE_API_BASE_URL || ''
const TOKEN_KEY = 'news.reporterToken'

export const reporterSession = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

async function request(path, { body, auth, ...options } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (auth) headers.Authorization = `Bearer ${reporterSession.get()}`
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`)
    error.status = response.status
    throw error
  }
  return data
}

export const portalApi = {
  register: (body) => request('/api/reporter/register', { method: 'POST', body }),
  login: (body) => request('/api/reporter/login', { method: 'POST', body }),
  getDashboard: () => request('/api/reporter/dashboard', { auth: true }),
  submitNews: (body) => request('/api/reporter/news', { method: 'POST', body, auth: true }),
  getEpapers: () => request('/api/user/epapers'),
  sendContact: (body) => request('/api/user/contact', { method: 'POST', body }),
  like: (id, liked) =>
    request(`/api/user/news/${encodeURIComponent(id)}/like`, { method: 'POST', body: { liked } }),
}
