import { useEffect, useRef, useState } from 'react'
import { getPlaces } from '../maps/places'

/**
 * Address box with Google Maps suggestions (India only).
 * Typing still works if Maps is unavailable; picking a suggestion calls
 * onSelect({ address, city, district, pincode, state, lat, lng }).
 */
function AddressAutocomplete({ value, onChange, onSelect, placeholder }) {
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [status, setStatus] = useState('')
  const [unavailable, setUnavailable] = useState(false)
  const timer = useRef(null)
  const lastQuery = useRef('')

  useEffect(() => () => clearTimeout(timer.current), [])

  const search = (text) => {
    clearTimeout(timer.current)
    const q = text.trim()
    if (q.length < 3 || unavailable) {
      setItems([])
      setOpen(false)
      return
    }
    timer.current = setTimeout(async () => {
      lastQuery.current = q
      setStatus('searching')
      try {
        const places = await getPlaces()
        const results = await places.search(q)
        if (lastQuery.current !== q) return
        setItems(results.slice(0, 5))
        setActive(-1)
        setOpen(true)
        setStatus(results.length ? '' : 'empty')
      } catch (err) {
        console.warn('Address suggestions unavailable:', err)
        setUnavailable(true)
        setStatus('')
        setOpen(false)
      }
    }, 300)
  }

  const choose = async (item) => {
    setOpen(false)
    setItems([])
    setStatus('loading')
    try {
      const places = await getPlaces()
      const fields = await places.details(item)
      onSelect(fields)
      setStatus('picked')
    } catch {
      onChange([item.main, item.secondary].filter(Boolean).join(', '))
      setStatus('')
    }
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
    <div className="addr-ac">
      <div className="addr-ac-box">
        <span className="addr-ac-icon" aria-hidden="true">📍</span>
        <textarea
          rows="2"
          value={value}
          placeholder={placeholder}
          autoComplete="street-address"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          onChange={(e) => {
            onChange(e.target.value)
            setStatus('')
            search(e.target.value)
          }}
          onKeyDown={onKeyDown}
          onFocus={() => items.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
        {status === 'searching' && <span className="addr-ac-spinner" aria-hidden="true" />}
        {open && items.length > 0 && (
          <ul className="addr-ac-list" role="listbox">
            {items.map((item, i) => (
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
            ))}
            <li className="addr-ac-brand" aria-hidden="true">powered by Google</li>
          </ul>
        )}
      </div>

      {status === 'empty' && <small className="kyc-hint">No matching address found. You can type it yourself.</small>}
      {status === 'loading' && <small className="kyc-hint">Filling address details...</small>}
      {status === 'picked' && (
        <small className="kyc-hint addr-ac-ok">✓ City, pincode and state filled. Add house / flat no. if missing.</small>
      )}
      {!unavailable && !status && <small className="kyc-hint">Start typing your area or landmark to see suggestions.</small>}
    </div>
  )
}

export default AddressAutocomplete
