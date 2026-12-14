// Loads the Google Maps JavaScript API once (key from VITE_GOOGLE_MAPS_API_KEY in frontend/.env).
export const GOOGLE_MAPS_KEY = String(import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '')
  .trim()
  .replace(/^['"]|['"]$/g, '')

let loading = null

/** Resolves with `window.google`, or rejects with a readable message. */
export function loadGoogleMaps() {
  if (window.google?.maps) return Promise.resolve(window.google)
  if (!GOOGLE_MAPS_KEY) {
    return Promise.reject(new Error('Google Maps API key missing: add VITE_GOOGLE_MAPS_API_KEY to frontend/.env'))
  }
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_MAPS_KEY)}&libraries=places,geometry&v=weekly`
      script.async = true
      script.onload = () =>
        window.google?.maps ? resolve(window.google) : reject(new Error('Google Maps failed to load'))
      script.onerror = () => {
        loading = null
        reject(new Error('Could not load Google Maps. Check the internet connection and API key.'))
      }
      document.head.appendChild(script)
    })
  }
  return loading
}

export const INDIA_CENTER = { lat: 20.5937, lng: 78.9629 }

/** {latitude, longitude}[] -> {lat, lng}[] for Google Maps. */
export const toPath = (coordinates = []) => coordinates.map((c) => ({ lat: c.latitude, lng: c.longitude }))

/** Fit the map to every point of the given zones. */
export function fitToZones(google, map, zones) {
  const bounds = new google.maps.LatLngBounds()
  let any = false
  for (const zone of zones) {
    for (const p of toPath(zone.coordinates)) {
      bounds.extend(p)
      any = true
    }
  }
  if (any) map.fitBounds(bounds)
}
