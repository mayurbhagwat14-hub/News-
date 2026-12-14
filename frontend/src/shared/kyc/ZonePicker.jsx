import { useEffect, useState } from 'react'
import { detectMyZone, zoneApi } from '../../user/services/zoneApi'

/** Zone dropdown (active zones) with a "use my location" button that detects the zone by GPS. */
function ZonePicker({ value, onChange }) {
  const [zones, setZones] = useState([])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    zoneApi
      .list()
      .then((res) => setZones(res.zones || []))
      .catch(() => setMessage('Could not load zones'))
  }, [])

  const detect = async () => {
    setBusy(true)
    setMessage('')
    try {
      const res = await detectMyZone()
      if (res.zone) {
        onChange(res.zone.id)
        setMessage(`Detected: ${res.zone.name}`)
      } else {
        setMessage('Your location is outside our zones. Pick the nearest zone from the list.')
      }
    } catch (err) {
      setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="kyc-field">
      <span>Zone (your area) *</span>
      <div className="kyc-zone-row">
        <select required value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{zones.length ? 'Select zone' : 'No zones available yet'}</option>
          {zones.map((z) => (
            <option key={z.id} value={z.id}>{z.name}</option>
          ))}
        </select>
        <button type="button" className="kyc-ghost-btn" onClick={detect} disabled={busy}>
          {busy ? 'Detecting...' : '📍 Use my location'}
        </button>
      </div>
      {message && <small className="kyc-hint">{message}</small>}
    </div>
  )
}

export default ZonePicker
