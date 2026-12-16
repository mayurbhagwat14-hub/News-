import { useEffect, useRef, useState } from 'react'
import { getPlaces, matchState } from '../../shared/maps/places'
import { newsApi } from '../services/newsApi'
import './LocationPicker.css'

const RECENT_KEY = 'news.recentLocations'

const POPULAR = [
  { city: 'Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209 },
  { city: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777 },
  { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { city: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  { city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { city: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867 },
  { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  { city: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { city: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
  { city: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  { city: 'Jabalpur', state: 'Madhya Pradesh', lat: 23.1815, lng: 79.9864 },
  { city: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
]

const readRecent = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]')
  } catch {
    return []
  }
}

/** Search India's cities: Google Places when the key allows it, otherwise OpenStreetMap via our backend. */
async function searchCities(query, google) {
  if (google.current !== false) {
    try {
      const places = await getPlaces()
      const results = await places.search(query, { regions: true })
      google.current = true
      return results.map((r) => ({ id: r.id, title: r.main, subtitle: r.secondary, source: 'google', raw: r }))
    } catch {
      google.current = false
    }
  }
  const { places = [] } = await newsApi.searchPlaces(query)
  return places.map((p, i) => ({
    id: `osm-${i}-${p.latitude}`,
    title: p.city || p.displayName.split(',')[0],
    subtitle: p.displayName.split(',').slice(1).join(',').trim(),
    source: 'osm',
    raw: p,
  }))
}

/** A search result -> { city, state, lat, lng } (Google needs one more call for details). */
async function resolve(item) {
  if (item.source === 'google') {
    const places = await getPlaces()
    const d = await places.details(item.raw)
    return { city: d.city || d.district || item.title, state: d.state, lat: d.lat, lng: d.lng }
  }
  const p = item.raw
  return { city: p.city || item.title, state: matchState(p.state), lat: p.latitude, lng: p.longitude }
}

/**
 * Bottom sheet to change the news location: current GPS location, search (Google Maps / OpenStreetMap),
 * recent picks, popular cities or all of India.
 */
function LocationPicker({ open, current, detecting, onClose, onPick, onUseCurrent }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('')
  const [recent] = useState(readRecent)
  const google = useRef(null)
  const timer = useRef(null)
  const latest = useRef('')
  const inputRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const focus = setTimeout(() => inputRef.current?.focus(), 200)
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      clearTimeout(focus)
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  useEffect(() => () => clearTimeout(timer.current), [])

  if (!open) return null

  const search = (text) => {
    setQuery(text)
    clearTimeout(timer.current)
    const q = text.trim()
    if (q.length < 2) {
      setResults([])
      setStatus('')
      return
    }
    setStatus('searching')
    timer.current = setTimeout(async () => {
      latest.current = q
      try {
        const found = await searchCities(q, google)
        if (latest.current !== q) return
        setResults(found.slice(0, 7))
        setStatus(found.length ? '' : 'empty')
      } catch {
        if (latest.current === q) setStatus('error')
      }
    }, 350)
  }

  const pick = (place) => {
    if (place.city) {
      const next = [place, ...readRecent().filter((r) => r.city !== place.city || r.state !== place.state)].slice(0, 4)
      localStorage.setItem(RECENT_KEY, JSON.stringify(next))
    }
    onPick(place)
  }

  const choose = async (item) => {
    setStatus('loading')
    try {
      pick(await resolve(item))
    } catch {
      setStatus('error')
    }
  }

  const isCurrent = (p) => current.district === p.city && current.state === p.state

  return (
    <div className="lp-backdrop" onClick={onClose}>
      <div className="lp-sheet" role="dialog" aria-modal="true" aria-label="Select location" onClick={(e) => e.stopPropagation()}>
        <span className="lp-grabber" aria-hidden="true" />
        <header className="lp-head">
          <div>
            <h2>Select your location</h2>
            <p>See news from your city and state first</p>
          </div>
          <button type="button" className="lp-close" onClick={onClose} aria-label="Close">✕</button>
        </header>

        <label className="lp-search">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <line x1="15.5" y1="15.5" x2="21" y2="21" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Search city, district or area"
            autoComplete="off"
          />
          {status === 'searching' && <span className="lp-spinner" aria-hidden="true" />}
          {query && status !== 'searching' && (
            <button type="button" className="lp-clear" onClick={() => search('')} aria-label="Clear search">✕</button>
          )}
        </label>

        <button type="button" className="lp-gps" onClick={onUseCurrent} disabled={detecting}>
          <span className="lp-gps-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <circle cx="12" cy="12" r="3.5" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
              <circle cx="12" cy="12" r="8" />
            </svg>
          </span>
          <span>
            <strong>{detecting ? 'Detecting your location...' : 'Use my current location'}</strong>
            <small>Using GPS</small>
          </span>
        </button>

        <div className="lp-body">
          {query.trim().length >= 2 ? (
            <>
              {status === 'empty' && <p className="lp-msg">No place found for “{query}”. Try another spelling.</p>}
              {status === 'error' && <p className="lp-msg is-error">Could not search right now. Check your internet and try again.</p>}
              {status === 'loading' && <p className="lp-msg">Setting location...</p>}
              {results.length > 0 && (
                <ul className="lp-list">
                  {results.map((r) => (
                    <li key={r.id}>
                      <button type="button" onClick={() => choose(r)}>
                        <span className="lp-pin" aria-hidden="true">📍</span>
                        <span>
                          <strong>{r.title}</strong>
                          {r.subtitle && <small>{r.subtitle}</small>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {results.length > 0 && (
                <p className="lp-credit">{results[0].source === 'google' ? 'powered by Google' : 'Map data © OpenStreetMap'}</p>
              )}
            </>
          ) : (
            <>
              {recent.length > 0 && (
                <section>
                  <h3>Recent</h3>
                  <ul className="lp-list">
                    {recent.map((p) => (
                      <li key={`${p.city}-${p.state}`}>
                        <button type="button" onClick={() => pick(p)} className={isCurrent(p) ? 'is-current' : ''}>
                          <span className="lp-pin" aria-hidden="true">🕘</span>
                          <span>
                            <strong>{p.city}</strong>
                            {p.state && <small>{p.state}</small>}
                          </span>
                          {isCurrent(p) && <em>Current</em>}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section>
                <h3>Popular cities</h3>
                <div className="lp-chips">
                  {POPULAR.map((p) => (
                    <button
                      key={p.city}
                      type="button"
                      className={isCurrent(p) ? 'is-current' : ''}
                      onClick={() => pick(p)}
                    >
                      {p.city}
                    </button>
                  ))}
                </div>
              </section>

              <button
                type="button"
                className={`lp-all ${current.state === 'all' ? 'is-current' : ''}`}
                onClick={() => onPick({ city: '', state: '' })}
              >
                🇮🇳 Show news from all of India
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default LocationPicker
