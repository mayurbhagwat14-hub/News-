import { useState } from 'react'
import { DISTRICTS, STATES, citiesOf } from '../../user/config/regions'
import { SOCIAL_PLATFORMS, platformOf } from '../../shared/socialPlatforms'

const OTHER = '__other__'

/**
 * Dropdown of `options`, with "Other (type it)" for a value that is not listed.
 * A saved value that is not in the list opens straight in typing mode.
 */
function ChoiceField({ label, value, options, onChange, placeholder, disabled }) {
  const [typing, setTyping] = useState(false)
  const custom = typing || (value && !options.includes(value))

  return (
    <label className="field">
      <span>{label}</span>
      {custom ? (
        <div className="nf-choice-custom">
          <input
            type="text"
            value={value}
            autoFocus={typing}
            onChange={(e) => onChange(e.target.value)}
            placeholder={`Type ${label.toLowerCase()}`}
          />
          {options.length > 0 && (
            <button
              type="button"
              className="admin-btn-ghost"
              title="Choose from the list"
              onClick={() => {
                setTyping(false)
                onChange('')
              }}
            >
              List
            </button>
          )}
        </div>
      ) : (
        <select
          value={value}
          disabled={disabled}
          onChange={(e) => {
            if (e.target.value === OTHER) {
              setTyping(true)
              onChange('')
            } else onChange(e.target.value)
          }}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
          <option value={OTHER}>Other (type it)…</option>
        </select>
      )}
    </label>
  )
}

/** State → District → City, each a dropdown driven by the one before it. */
export function RegionSelect({ state, district, city, onChange }) {
  return (
    <>
      <ChoiceField
        label="State"
        value={state}
        options={STATES}
        placeholder="Select state"
        onChange={(next) => onChange({ state: next, district: '', city: '' })}
      />
      <ChoiceField
        key={`d-${state}`}
        label="District"
        value={district}
        options={DISTRICTS[state] || []}
        placeholder={state ? 'Select district' : 'Select state first'}
        onChange={(next) => {
          const cities = citiesOf(next)
          onChange({ state, district: next, city: cities.length === 1 ? cities[0] : '' })
        }}
      />
      <ChoiceField
        key={`c-${district}`}
        label="City / Town"
        value={city}
        options={citiesOf(district)}
        placeholder={district ? 'Select city' : 'Select district first'}
        onChange={(next) => onChange({ state, district, city: next })}
      />
    </>
  )
}


/** Links to this news on social media: one row per link, platform + URL. */
export function SocialLinksField({ links, onChange }) {
  const update = (i, patch) => onChange(links.map((l, j) => (j === i ? { ...l, ...patch } : l)))
  const used = new Set(links.map((l) => l.platform))
  const nextPlatform = SOCIAL_PLATFORMS.find((p) => !used.has(p.id))?.id || 'website'

  return (
    <div className="map-picker-box nf-social">
      <span className="map-picker-title">Social media links (optional)</span>
      <p className="admin-muted">Facebook post, Instagram reel, YouTube video etc. of this news. Shown as buttons under the story.</p>
      {links.map((link, i) => {
        const platform = platformOf(link.platform)
        return (
          <div key={i} className="nf-social-row">
            <select value={link.platform} onChange={(e) => update(i, { platform: e.target.value })}>
              {SOCIAL_PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>{p.id === 'website' ? 'Website / other' : p.label}</option>
              ))}
            </select>
            <input
              type="url"
              required
              value={link.url}
              placeholder={platform.placeholder}
              onChange={(e) => update(i, { url: e.target.value })}
            />
            <button
              type="button"
              className="admin-btn-ghost"
              aria-label="Remove link"
              onClick={() => onChange(links.filter((_, j) => j !== i))}
            >
              ✕
            </button>
          </div>
        )
      })}
      {links.length < 10 && (
        <button
          type="button"
          className="admin-btn-secondary nf-add-link"
          onClick={() => onChange([...links, { platform: nextPlatform, url: '' }])}
        >
          + Add social link
        </button>
      )}
    </div>
  )
}
