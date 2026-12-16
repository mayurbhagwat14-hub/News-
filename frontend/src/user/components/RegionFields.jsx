import { useEffect, useRef, useState } from 'react'
import { getPlaces, matchState } from '../../shared/maps/places'
import { DISTRICTS, STATES } from '../config/regions'
import './RegionFields.css'

/** State named in a Google suggestion's second line ("Indore, Madhya Pradesh, India"). */
const stateIn = (text) =>
  String(text || '')
    .split(',')
    .map((part) => matchState(part.trim()))
    .find(Boolean) || ''

/**
 * District / city text box with Google Maps suggestions, limited to the chosen state.
 * Falls back to a plain text box when Maps is not available.
 */
function DistrictInput({ state, value, onPick, onType }) {
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [searching, setSearching] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const timer = useRef(null)
  const latest = useRef('')

  useEffect(() => () => clearTimeout(timer.current), [])

  const search = (text) => {
    clearTimeout(timer.current)
    const q = text.trim()
    if (q.length < 2 || unavailable) {
      setItems([])
      setOpen(false)
      return
    }
    timer.current = setTimeout(async () => {
      const query = state ? `${q}, ${state}` : q
      latest.current = query
      setSearching(true)
      try {
        const places = await getPlaces()
        const results = await places.search(query, { regions: true })
        if (latest.current !== query) return
        const inState = state ? results.filter((r) => !stateIn(r.secondary) || stateIn(r.secondary) === state) : results
        setItems(inState.slice(0, 6))
        setActive(-1)
        setOpen(true)
      } catch (err) {
        console.warn('District suggestions unavailable:', err)
        setUnavailable(true)
        setOpen(false)
      } finally {
        setSearching(false)
      }
    }, 250)
  }

  const choose = (item) => {
    setOpen(false)
    setItems([])
    onPick({ district: item.main, state: stateIn(item.secondary) || state })
  }

  const onKeyDown = (e) => {
    if (!open || !items.length) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % items.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i <= 0 ? items.length - 1 : i - 1))
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      choose(items[active])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="place-ac">
      <input
        value={value}
        placeholder={state ? `Search district in ${state}` : 'Search district or city'}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        onChange={(e) => {
          onType(e.target.value)
          search(e.target.value)
        }}
        onKeyDown={onKeyDown}
        onFocus={() => items.length && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {searching && <span className="place-ac-spinner" aria-hidden="true" />}
      {open && (
        <ul className="place-ac-list" role="listbox">
          {items.length === 0 ? (
            <li className="place-ac-none">No matching place. You can keep what you typed.</li>
          ) : (
            items.map((item, i) => (
              <li
                key={item.id}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'is-active' : ''}
                onMouseDown={(e) => {
                  e.preventDefault()
                  choose(item)
                }}
              >
                <span aria-hidden="true">📍</span>
                <div>
                  <strong>{item.main}</strong>
                  {item.secondary && <small>{item.secondary}</small>}
                </div>
              </li>
            ))
          )}
          <li className="place-ac-brand" aria-hidden="true">powered by Google</li>
        </ul>
      )}
    </div>
  )
}

/** State dropdown + district (dropdown where we have a list, otherwise Google suggestions). */
function RegionFields({ state, district, onChange }) {
  const districts = DISTRICTS[state]

  return (
    <>
      <label className="portal-field">
        <span>State</span>
        <select value={state} onChange={(e) => onChange({ state: e.target.value, district: '' })}>
          <option value="">Select state</option>
          {STATES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="portal-field">
        <span>District</span>
        {districts ? (
          <select value={district} onChange={(e) => onChange({ state, district: e.target.value })}>
            <option value="">Select district</option>
            {districts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        ) : (
          <DistrictInput
            state={state}
            value={district}
            onType={(text) => onChange({ state, district: text })}
            onPick={(picked) => {
              const nextState = picked.state || state
              const list = DISTRICTS[nextState]
              // States with a fixed list use a dropdown: keep the pick only if it is in that list.
              const nextDistrict = list
                ? list.find((d) => d.toLowerCase() === picked.district.toLowerCase()) || ''
                : picked.district
              onChange({ state: nextState, district: nextDistrict })
            }}
          />
        )}
      </label>
    </>
  )
}

export default RegionFields
