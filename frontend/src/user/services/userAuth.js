const API_BASE = import.meta.env.VITE_API_BASE_URL || ''
import { uploadMedia } from '../../shared/uploadMedia'
const TOKEN_KEY = 'news.userToken'
const USER_KEY = 'news.user'

export const userSession = {
  token: () => localStorage.getItem(TOKEN_KEY),
  user: () => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
    } catch {
      return null
    }
  },
  isLoggedIn: () => Boolean(localStorage.getItem(TOKEN_KEY)),
  set: (token, user) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  },
}

async function request(path, { body, auth, ...options } = {}) {
  const isForm = body instanceof FormData
  const headers = isForm ? {} : { 'Content-Type': 'application/json' }
  if (auth) headers.Authorization = `Bearer ${userSession.token()}`
  const response = await fetch(`${API_BASE}/api/user${path}`, {
    ...options,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`)
    error.status = response.status
    throw error
  }
  return data
}

export const userAuthApi = {
  sendOtp: (body) => request('/auth/send-otp', { method: 'POST', body }),
  verifyOtp: (body) => request('/auth/verify-otp', { method: 'POST', body }),
  me: () => request('/auth/me', { auth: true }),
  logout: () => request('/auth/logout', { method: 'POST', auth: true }),
  setZone: (zoneId) => request('/auth/zone', { method: 'POST', body: { zoneId }, auth: true }),
  submitKyc: (formData) => request('/auth/kyc', { method: 'POST', body: formData, auth: true }),
  submitNews: (body) => request('/submissions', { method: 'POST', body, auth: true }),
  mySubmissions: () => request('/submissions', { auth: true }),
  getWallet: () => request('/wallet', { auth: true }),
  withdraw: (amount) => request('/wallet/withdraw', { method: 'POST', body: { amount }, auth: true }),
  uploadMedia: (file, onProgress) => uploadMedia('/api/user/uploads', userSession.token(), file, onProgress),
  getProfileRequest: () => request('/auth/profile-request', { auth: true }),
  requestProfileUpdate: (formData) => request('/auth/profile-request', { method: 'POST', body: formData, auth: true }),
}
