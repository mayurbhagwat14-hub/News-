import { useEffect, useState } from 'react'
import { INDIA_CENTER, loadGoogleMaps } from './googleMaps'

/** Creates a Google Map in `containerRef` once the API is loaded. */
export function useGoogleMap(containerRef, options) {
  const [state, setState] = useState({ google: null, map: null, error: '' })

  useEffect(() => {
    let cancelled = false
    loadGoogleMaps()
      .then((google) => {
        if (cancelled || !containerRef.current) return
        const map = new google.maps.Map(containerRef.current, {
          center: INDIA_CENTER,
          zoom: 5,
          mapTypeControl: true,
          streetViewControl: false,
          fullscreenControl: true,
          gestureHandling: 'greedy',
          clickableIcons: false,
          ...options,
        })
        setState({ google, map, error: '' })
      })
      .catch((err) => !cancelled && setState({ google: null, map: null, error: err.message }))
    return () => {
      cancelled = true
    }
    // The map is created once; later option changes are applied by the caller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef])

  return state
}
