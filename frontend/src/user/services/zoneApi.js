const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

async function get(path) {
  const response = await fetch(`${API_BASE}${path}`)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`)
  return data
}

const ZONE_KEY = 'news.zone'

/** The zone detected for this device, kept so the feed can use it. */
export const savedZone = {
  get: () => {
    try {
      return JSON.parse(localStorage.getItem(ZONE_KEY) || 'null')
    } catch {
      return null
    }
  },
  set: (zone) => (zone ? localStorage.setItem(ZONE_KEY, JSON.stringify(zone)) : localStorage.removeItem(ZONE_KEY)),
}

export const zoneApi = {
  list: () => get('/api/user/zones'),
  detect: (lat, lng) => get(`/api/user/zones/detect?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`),
}

/** Ask the browser for GPS and return the zone there ({ status, zone }). */
export function detectMyZone() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Location is not available on this device'))
    navigator.geolocation.getCurrentPosition(
      (pos) => zoneApi.detect(pos.coords.latitude, pos.coords.longitude).then(resolve, reject),
      () => reject(new Error('Allow location access to detect your zone, or pick it from the list')),
      { timeout: 10000, enableHighAccuracy: true }
    )
  })
}
