import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { fitToZones, toPath } from '../../../shared/maps/googleMaps'
import { useGoogleMap } from '../../../shared/maps/useGoogleMap'
import { adminApi } from '../../adminApi'
import Icon from '../../icons'
import './zones.css'

const COLORS = ['#2563eb', '#16a34a', '#dc2626', '#9333ea', '#ea580c', '#0891b2', '#ca8a04', '#db2777']

/**
 * /admin/zones/map: every zone on one map.
 * /admin/zones/:id: the same map focused on one zone, with its reporters and users.
 */
function ZonesMap() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { newsroom } = useOutletContext()
  const mapRef = useRef(null)
  const { google, map, error: mapError } = useGoogleMap(mapRef)
  const [zones, setZones] = useState([])
  const [error, setError] = useState('')
  const polygonsRef = useRef(new Map())

  useEffect(() => {
    adminApi
      .getZones()
      .then((res) => setZones(res.zones))
      .catch((err) => setError(err.message))
  }, [])

  const colorOf = useMemo(() => {
    const colors = new Map(zones.map((z, i) => [z.id, COLORS[i % COLORS.length]]))
    return (zoneId) => colors.get(zoneId) || COLORS[0]
  }, [zones])

  // Draw all zones once; clicking a zone opens its details.
  useEffect(() => {
    if (!google || !map || zones.length === 0) return undefined
    const polygons = polygonsRef.current
    polygons.forEach((p) => p.setMap(null))
    polygons.clear()
    const info = new google.maps.InfoWindow()
    for (const zone of zones) {
      const color = colorOf(zone.id)
      const polygon = new google.maps.Polygon({
        paths: toPath(zone.coordinates),
        strokeColor: color,
        strokeWeight: 2,
        fillColor: color,
        fillOpacity: zone.isActive ? 0.22 : 0.06,
      })
      polygon.setMap(map)
      polygon.addListener('mouseover', (e) => {
        const safe = zone.name.replace(/</g, '&lt;')
        info.setContent(`<strong>${safe}</strong><br/>${zone.reporterCount} reporters • ${zone.userCount} users`)
        info.setPosition(e.latLng)
        info.open(map)
      })
      polygon.addListener('mouseout', () => info.close())
      polygon.addListener('click', () => navigate(`/admin/zones/${zone.id}`))
      polygons.set(zone.id, polygon)
    }
    return () => {
      polygons.forEach((p) => p.setMap(null))
      polygons.clear()
    }
  }, [google, map, zones, colorOf, navigate])

  // Highlight and zoom to the selected zone (or show all).
  useEffect(() => {
    if (!google || !map || zones.length === 0) return
    polygonsRef.current.forEach((polygon, zoneId) =>
      polygon.setOptions({ strokeWeight: zoneId === id ? 4 : 2, zIndex: zoneId === id ? 2 : 1 })
    )
    const selected = zones.find((z) => z.id === id)
    fitToZones(google, map, selected ? [selected] : zones)
  }, [google, map, zones, id])

  const zone = zones.find((z) => z.id === id)
  const reporters = (newsroom?.reporters || []).filter((r) => id && r.zoneId === id)
  const users = (newsroom?.users || []).filter((u) => id && u.zoneId === id)

  return (
    <>
      <div className="zone-head">
        <div>
          <h2>{zone ? zone.name : 'All Zones Map'}</h2>
          <p>{zone ? zone.serviceLocation || zone.country : 'Click a zone to see who works and reads there.'}</p>
        </div>
        <div className="zone-head-actions">
          {zone && (
            <Link to={`/admin/zones/${zone.id}/edit`} className="admin-btn-secondary">
              <Icon name="edit" size={16} /> Edit Zone
            </Link>
          )}
          <Link to="/admin/zones" className="admin-btn-ghost">Back to zones</Link>
        </div>
      </div>

      {error && <div className="admin-banner is-error">{error}</div>}

      <div className="zones-map-layout">
        <aside className="admin-panel">
          <h2>Zones ({zones.length})</h2>
          <div className="zones-map-list">
            <button type="button" className={!id ? 'is-active' : ''} onClick={() => navigate('/admin/zones/map')}>
              <strong>Show all</strong>
            </button>
            {zones.map((z) => (
              <button
                key={z.id}
                type="button"
                className={z.id === id ? 'is-active' : ''}
                onClick={() => navigate(`/admin/zones/${z.id}`)}
                style={{ borderLeft: `4px solid ${colorOf(z.id)}` }}
              >
                <strong>{z.name}</strong> {!z.isActive && <span className="adm-pill is-blocked">inactive</span>}
                <small>{z.reporterCount} reporters • {z.userCount} users • {z.articleCount} news</small>
              </button>
            ))}
          </div>
        </aside>

        <section className="admin-panel">
          <div className="zone-map">
            <div ref={mapRef} />
            {!map && <div className="zone-map-overlay">{mapError || 'Loading map...'}</div>}
          </div>
        </section>
      </div>

      {zone && (
        <div className="zone-form-grid" style={{ marginTop: 16, gridTemplateColumns: '1fr 1fr' }}>
          <PeopleList title="Reporters" kind="reporters" people={reporters} />
          <PeopleList title="Users" kind="users" people={users} />
        </div>
      )}
    </>
  )
}

function PeopleList({ title, kind, people }) {
  return (
    <section className="admin-panel">
      <h2>{title} in this zone ({people.length})</h2>
      {people.length === 0 && <p className="admin-muted">None yet.</p>}
      {people.map((p) => (
        <Link key={p.id} to={`/admin/${kind}/${p.id}`} className="newsroom-row" style={{ textDecoration: 'none', color: 'inherit' }}>
          <span>
            <strong>{p.name}</strong> <span className="admin-muted">{p.phone}</span>
          </span>
          <span className={`adm-pill is-${p.kycStatus === 'verified' ? 'approved' : p.kycStatus}`}>KYC {p.kycStatus.replace('_', ' ')}</span>
        </Link>
      ))}
    </section>
  )
}

export default ZonesMap
