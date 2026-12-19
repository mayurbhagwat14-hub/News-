import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { engagementApi } from '../services/engagementApi'
import { userSession } from '../services/userAuth'

/**
 * Like / comment / share / view counts for a set of news ids, plus a like toggle.
 * Liking needs login: a logged-out user is sent to the login screen and brought back.
 */
export function useEngagement(ids) {
  const navigate = useNavigate()
  const location = useLocation()
  const [items, setItems] = useState({})
  const busy = useRef(new Set())
  const key = ids.join(',')

  useEffect(() => {
    if (!key) return
    let cancelled = false
    engagementApi
      .get(key.split(','))
      .then((res) => !cancelled && setItems((prev) => ({ ...prev, ...res.items })))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [key])

  const patch = useCallback((id, values) => setItems((prev) => ({ ...prev, [id]: { ...prev[id], ...values } })), [])

  const requireLogin = useCallback(() => {
    if (userSession.isLoggedIn()) return true
    navigate('/user/login', { state: { from: location.pathname } })
    return false
  }, [navigate, location.pathname])

  const toggleLike = useCallback(
    async (id) => {
      if (!requireLogin() || busy.current.has(id)) return
      busy.current.add(id)
      const was = items[id] || {}
      const liked = !was.liked
      patch(id, { liked, likes: Math.max(0, (was.likes || 0) + (liked ? 1 : -1)) }) // show it at once
      try {
        const res = await engagementApi.like(id, liked)
        patch(id, res)
      } catch (err) {
        patch(id, { liked: was.liked, likes: was.likes })
        if (err.status === 401) {
          userSession.clear()
          requireLogin()
        }
      } finally {
        busy.current.delete(id)
      }
    },
    [items, patch, requireLogin],
  )

  return { items, patch, toggleLike, requireLogin }
}

/** 1200 -> 1.2K, 1500000 -> 1.5M */
export const compactCount = (n = 0) =>
  n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}K` : String(n)
