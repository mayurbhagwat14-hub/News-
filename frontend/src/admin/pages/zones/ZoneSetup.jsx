import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi } from '../../adminApi'
import Icon from '../../icons'
import './zones.css'

/** /admin/zones: every zone with its reporters, users and news, plus add / edit / delete. */
function ZoneSetup() {
  const [zones, setZones] = useState(null)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(
    () =>
      adminApi
        .getZones()
        .then((res) => setZones(res.zones))
        .catch((err) => setError(err.message)),
    []
  )

  useEffect(() => {
    load()
  }, [load])

  const run = async (action) => {
    setError('')
    try {
      await action()
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  const remove = (zone) => {
    if (window.confirm(`Delete zone "${zone.name}"? This cannot be undone.`)) {
      run(() => adminApi.deleteZone(zone.id))
    }
  }

  const search = query.trim().toLowerCase()
  const shown = (zones || []).filter(
    (z) => z.name.toLowerCase().includes(search) || (z.serviceLocation || '').toLowerCase().includes(search)
  )

  return (
    <>
      <div className="zone-head">
        <div>
          <h2>Zone Setup</h2>
          <p>Zones decide which area a reporter covers and which local news a user sees first.</p>
        </div>
        <div className="zone-head-actions">
          <Link to="/admin/zones/map" className="admin-btn-secondary">
            <Icon name="map" size={16} /> View Map
          </Link>
          <Link to="/admin/zones/new" className="admin-btn-primary">
            <Icon name="add" size={16} /> Add Zone
          </Link>
        </div>
      </div>

      {error && <div className="admin-banner is-error">{error}</div>}

      <section className="admin-panel">
        <input
          className="zone-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search zones by name or location..."
        />
      </section>
      <br />

      {!zones && !error && <p className="admin-muted">Loading zones...</p>}

      {zones && shown.length === 0 && (
        <div className="zone-empty">
          <h3>No zones found</h3>
          <p>{search ? 'Try a different search.' : 'Create your first zone by drawing it on the map.'}</p>
          {!search && (
            <Link to="/admin/zones/new" className="admin-btn-primary zone-btn">
              <Icon name="add" size={16} /> Add Zone
            </Link>
          )}
        </div>
      )}

      <div className="zone-grid">
        {shown.map((zone) => (
          <article key={zone.id} className={`zone-card ${zone.isActive ? '' : 'is-inactive'}`}>
            <div className="zone-card-top">
              <div>
                <h3>{zone.name}</h3>
                <p>{zone.serviceLocation || zone.country}</p>
              </div>
              <div className="zone-icon-btns">
                <Link to={`/admin/zones/${zone.id}`} title="View">
                  <Icon name="eye" size={16} />
                </Link>
                <Link to={`/admin/zones/${zone.id}/edit`} title="Edit">
                  <Icon name="edit" size={16} />
                </Link>
                <button type="button" className="is-danger" title="Delete" onClick={() => remove(zone)}>
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </div>

            <div className="zone-counts">
              <div><strong>{zone.reporterCount}</strong><span>Reporters</span></div>
              <div><strong>{zone.userCount}</strong><span>Users</span></div>
              <div><strong>{zone.articleCount}</strong><span>News</span></div>
            </div>

            <div className="zone-card-foot">
              <span>{zone.coordinates?.length || 0} map points</span>
              <button
                type="button"
                className={`lang-switch ${zone.isActive ? 'is-on' : ''}`}
                aria-pressed={zone.isActive}
                title={zone.isActive ? 'Click to deactivate' : 'Click to activate'}
                onClick={() => run(() => adminApi.setZoneActive(zone.id, !zone.isActive))}
              >
                <span className="lang-switch-knob" /> {zone.isActive ? 'Active' : 'Inactive'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}

export default ZoneSetup
