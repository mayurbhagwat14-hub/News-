import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toPath } from '../../../shared/maps/googleMaps'
import { useGoogleMap } from '../../../shared/maps/useGoogleMap'
import { adminApi } from '../../adminApi'
import Icon from '../../icons'
import './zones.css'

const MIN_POINTS = 3
const MAX_POINTS = 20
const DRAW_COLOR = '#9333ea'
const OTHER_COLOR = '#3b82f6'

const round6 = (n) => parseFloat(n.toFixed(6))

/**
 * Sort points by angle around their centre so the polygon edges never cross,
 * while keeping every clicked point (same approach as the food app).
 */
function orderRadially(points) {
  if (points.length < 3) return points
  const cx = points.reduce((s, p) => s + p.lng, 0) / points.length
  const cy = points.reduce((s, p) => s + p.lat, 0) / points.length
  return [...points].sort((a, b) => Math.atan2(a.lat - cy, a.lng - cx) - Math.atan2(b.lat - cy, b.lng - cx))
}

const toCoordinates = (points) => points.map((p) => ({ latitude: round6(p.lat), longitude: round6(p.lng) }))

/** /admin/zones/new and /admin/zones/:id/edit: name the zone and draw it on Google Maps. */
function ZoneForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const mapRef = useRef(null)
  const searchRef = useRef(null)
  const { google, map, error: mapError } = useGoogleMap(mapRef)

  const [form, setForm] = useState({ name: '', serviceLocation: '', country: 'India', unit: 'kilometer', isActive: true })
  const [coordinates, setCoordinates] = useState([])
  const [otherZones, setOtherZones] = useState([])
  const [drawing, setDrawing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const polygonRef = useRef(null)
  const markersRef = useRef([])
  const pointsRef = useRef([]) // {lat, lng} clicked while drawing
  const drawingRef = useRef(false)
  const otherPolygonsRef = useRef([])

  // Load the zone being edited and the other zones (shown in blue for reference).
  useEffect(() => {
    adminApi
      .getZones()
      .then((res) => setOtherZones(res.zones.filter((z) => z.id !== id)))
      .catch(() => {})
    if (!isEdit) return
    adminApi
      .getZone(id)
      .then(({ zone }) => {
        setForm({
          name: zone.name,
          serviceLocation: zone.serviceLocation || '',
          country: zone.country || 'India',
          unit: zone.unit || 'kilometer',
          isActive: zone.isActive !== false,
        })
        setCoordinates(zone.coordinates || [])
      })
      .catch((err) => setError(err.message))
  }, [id, isEdit])

  const clearShapes = useCallback(() => {
    polygonRef.current?.setMap(null)
    polygonRef.current = null
    markersRef.current.forEach((m) => m.setMap(null))
    markersRef.current = []
  }, [])

  /** Final editable polygon: drag the white handles to adjust, midpoints to add points. */
  const drawEditablePolygon = useCallback(
    (coords) => {
      if (!google || !map || coords.length < 3) return
      clearShapes()
      const polygon = new google.maps.Polygon({
        paths: toPath(coords),
        strokeColor: DRAW_COLOR,
        strokeWeight: 3,
        fillColor: DRAW_COLOR,
        fillOpacity: 0.3,
        editable: true,
        zIndex: 2,
      })
      polygon.setMap(map)
      polygonRef.current = polygon
      const sync = () => {
        const next = []
        polygon.getPath().forEach((ll) => next.push({ latitude: round6(ll.lat()), longitude: round6(ll.lng()) }))
        setCoordinates(next)
      }
      const path = polygon.getPath()
      ;['set_at', 'insert_at', 'remove_at'].forEach((evt) => google.maps.event.addListener(path, evt, sync))
    },
    [google, map, clearShapes]
  )

  // Show the saved polygon once both the map and the zone are ready (edit mode).
  const drewSavedRef = useRef(false)
  useEffect(() => {
    if (!map || drewSavedRef.current || coordinates.length < 3) return
    drewSavedRef.current = true
    drawEditablePolygon(coordinates)
    const bounds = new google.maps.LatLngBounds()
    toPath(coordinates).forEach((p) => bounds.extend(p))
    map.fitBounds(bounds)
  }, [map, google, coordinates, drawEditablePolygon])

  // Other zones in blue, so new zones are drawn next to them, not over them.
  useEffect(() => {
    if (!google || !map) return
    otherPolygonsRef.current.forEach((p) => p.setMap(null))
    otherPolygonsRef.current = otherZones.map((zone) => {
      const polygon = new google.maps.Polygon({
        paths: toPath(zone.coordinates),
        strokeColor: OTHER_COLOR,
        strokeOpacity: 0.6,
        strokeWeight: 2,
        fillColor: OTHER_COLOR,
        fillOpacity: 0.12,
        clickable: true,
        zIndex: 0,
      })
      polygon.setMap(map)
      const info = new google.maps.InfoWindow({ content: '' })
      polygon.addListener('click', (e) => {
        if (drawingRef.current) return
        info.setContent(`<strong>${zone.name.replace(/</g, '&lt;')}</strong>`)
        info.setPosition(e.latLng)
        info.open(map)
      })
      return polygon
    })
  }, [google, map, otherZones])

  // Clicks add points while drawing (Google retired the DrawingManager, so this is manual).
  useEffect(() => {
    if (!google || !map) return undefined
    const renderDraft = () => {
      clearShapes()
      const ordered = orderRadially(pointsRef.current)
      if (ordered.length >= 2) {
        polygonRef.current = new google.maps.Polygon({
          paths: ordered,
          strokeColor: DRAW_COLOR,
          strokeWeight: 2,
          fillColor: DRAW_COLOR,
          fillOpacity: 0.3,
          clickable: false,
          zIndex: 1,
        })
        polygonRef.current.setMap(map)
      }
      markersRef.current = pointsRef.current.map(
        (p, i) =>
          new google.maps.Marker({
            position: p,
            map,
            clickable: false,
            title: `Point ${i + 1}`,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 7,
              fillColor: DRAW_COLOR,
              fillOpacity: 1,
              strokeColor: '#fff',
              strokeWeight: 2,
            },
          })
      )
      setCoordinates(toCoordinates(ordered))
    }
    const listener = map.addListener('click', (e) => {
      if (!drawingRef.current) return
      if (pointsRef.current.length >= MAX_POINTS) {
        setError(`At most ${MAX_POINTS} points. Click "Finish Drawing".`)
        return
      }
      pointsRef.current.push({ lat: e.latLng.lat(), lng: e.latLng.lng() })
      renderDraft()
    })
    return () => listener.remove()
  }, [google, map, clearShapes])

  // Place search to jump the map to a city or area.
  useEffect(() => {
    if (!google?.maps.places || !map || !searchRef.current) return
    const autocomplete = new google.maps.places.Autocomplete(searchRef.current, {
      componentRestrictions: { country: 'in' },
      fields: ['geometry', 'formatted_address', 'name'],
    })
    autocomplete.addListener('place_changed', () => {
      const place = autocomplete.getPlace()
      if (place.geometry?.viewport) map.fitBounds(place.geometry.viewport)
      else if (place.geometry?.location) {
        map.setCenter(place.geometry.location)
        map.setZoom(13)
      }
      setForm((f) => (f.serviceLocation ? f : { ...f, serviceLocation: place.formatted_address || place.name || '' }))
    })
  }, [google, map])

  const setDrawingMode = (on) => {
    drawingRef.current = on
    setDrawing(on)
    map?.setOptions({ draggableCursor: on ? 'crosshair' : null })
    otherPolygonsRef.current.forEach((p) => p.setOptions({ clickable: !on }))
  }

  const toggleDrawing = () => {
    setError('')
    if (!drawing) {
      clearShapes()
      pointsRef.current = []
      setCoordinates([])
      setDrawingMode(true)
      return
    }
    if (pointsRef.current.length < MIN_POINTS) {
      setError(`Click at least ${MIN_POINTS} points on the map to make a zone.`)
      return
    }
    const coords = toCoordinates(orderRadially(pointsRef.current))
    setCoordinates(coords)
    drawEditablePolygon(coords)
    setDrawingMode(false)
  }

  const clearDrawing = () => {
    clearShapes()
    pointsRef.current = []
    setCoordinates([])
    setDrawingMode(false)
  }

  const save = async (e) => {
    e.preventDefault()
    setError('')
    if (drawing) return setError('Click "Finish Drawing" first.')
    if (coordinates.length < MIN_POINTS) return setError('Draw the zone on the map (at least 3 points).')
    setSaving(true)
    try {
      await adminApi.saveZone(id, { ...form, coordinates })
      navigate('/admin/zones')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  return (
    <form onSubmit={save}>
      <div className="zone-head">
        <div>
          <h2>{isEdit ? 'Edit Zone' : 'Add New Zone'}</h2>
          <p>Name the zone, then draw its boundary on the map.</p>
        </div>
      </div>

      {error && <div className="admin-banner is-error">{error}</div>}

      <div className="zone-form-grid">
        <section className="admin-panel admin-form">
          <h2>Zone details</h2>
          <label className="field">
            <span>Country *</span>
            <select value={form.country} onChange={set('country')}>
              <option value="India">India</option>
            </select>
          </label>
          <label className="field">
            <span>Zone name *</span>
            <input required maxLength={80} value={form.name} onChange={set('name')} placeholder="e.g. Indore Central" />
          </label>
          <label className="field">
            <span>Area / city</span>
            <input maxLength={120} value={form.serviceLocation} onChange={set('serviceLocation')} placeholder="e.g. Indore, Madhya Pradesh" />
          </label>
          <label className="field">
            <span>Unit</span>
            <select value={form.unit} onChange={set('unit')}>
              <option value="kilometer">Kilometers (km)</option>
              <option value="miles">Miles (mi)</option>
            </select>
          </label>
          <label className="toggle-row">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            <span>Active (shown in the app)</span>
          </label>
          <p className="admin-muted">
            Points drawn: <strong>{coordinates.length}</strong>
            {coordinates.length > 0 && coordinates.length < MIN_POINTS && ' (minimum 3)'}
          </p>
        </section>

        <section className="admin-panel">
          <div className="zone-map-tools">
            <input ref={searchRef} className="zone-search" placeholder="Search a city or area on the map..." />
            <button type="button" className={drawing ? 'admin-btn-danger' : 'admin-btn-primary'} onClick={toggleDrawing} disabled={!map}>
              {drawing ? 'Finish Drawing' : coordinates.length ? 'Redraw' : 'Start Drawing'}
            </button>
            {coordinates.length > 0 && (
              <button type="button" className="admin-btn-secondary" onClick={clearDrawing}>
                Clear
              </button>
            )}
          </div>
          <p className={`zone-map-hint ${drawing ? 'is-drawing' : ''}`}>
            {drawing
              ? `Click on the map to add points (${MIN_POINTS}-${MAX_POINTS}), then click "Finish Drawing".`
              : coordinates.length >= MIN_POINTS
                ? 'Drag the white handles to adjust the boundary. Drag a middle handle to add a point.'
                : 'Click "Start Drawing", then click around the area on the map.'}
          </p>
          <div className="zone-map">
            <div ref={mapRef} />
            {!map && <div className="zone-map-overlay">{mapError || 'Loading map...'}</div>}
          </div>
          <div className="zone-legend">
            <span><i style={{ background: DRAW_COLOR }} />This zone</span>
            <span><i style={{ background: OTHER_COLOR }} />Other zones</span>
          </div>
        </section>
      </div>

      <div className="zone-form-actions">
        <button type="button" className="admin-btn-ghost" onClick={() => navigate('/admin/zones')}>
          Cancel
        </button>
        <button type="submit" className="admin-btn-primary zone-btn" disabled={saving}>
          <Icon name="check" size={16} /> {saving ? 'Saving...' : 'Save Zone'}
        </button>
      </div>
    </form>
  )
}

export default ZoneForm
