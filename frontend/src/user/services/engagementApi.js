import { userSession } from './userAuth'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

/** Likes, comments, shares and views. The user token is sent when logged in. */
async function request(path, { method = 'GET', body } = {}) {
  const token = userSession.token()
  const response = await fetch(`${API_BASE}/api/user${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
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

const enc = encodeURIComponent

export const engagementApi = {
  get: (ids) => request(`/engagement?ids=${ids.map(enc).join(',')}`),
  like: (id, liked) => request(`/news/${enc(id)}/like`, { method: 'POST', body: { liked } }),
  comments: (id) => request(`/news/${enc(id)}/comments`),
  addComment: (id, text, parentId) => request(`/news/${enc(id)}/comments`, { method: 'POST', body: { text, parentId } }),
  deleteComment: (commentId) => request(`/comments/${enc(commentId)}`, { method: 'DELETE' }),
  share: (id, channel) => request(`/news/${enc(id)}/share`, { method: 'POST', body: { channel } }),
  view: (id) => request(`/news/${enc(id)}/view`, { method: 'POST' }),
}
