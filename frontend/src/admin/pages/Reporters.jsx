import { useNavigate } from 'react-router-dom'
import { adminApi } from '../adminApi'
import { KYC_PILL } from './kycPill'
import { usePeopleFilter } from './usePeopleFilter'
import { useNewsroomAction } from './useNewsroomAction'
import './people.css'

/** /admin/reporters: reporters with zone and KYC; open one to verify documents. */
function Reporters() {
  const navigate = useNavigate()
  const { newsroom, error, run } = useNewsroomAction()
  const { shown, controls } = usePeopleFilter(newsroom?.reporters || [])
  if (!newsroom) return <p className="admin-muted">Loading...</p>

  const { reporters, zones = [] } = newsroom
  const zoneName = (id) => zones.find((z) => z.id === id)?.name || '—'
  const setStatus = (e, id, status) => {
    e.stopPropagation()
    run(() => adminApi.setPersonStatus('reporters', id, status))
  }

  return (
    <>
      {error && <div className="admin-banner is-error">{error}</div>}
      <section className="admin-panel">
        <h2>All Reporters ({reporters.length})</h2>
        <p className="admin-muted">Open a reporter to check their KYC documents. A Reporter ID can be approved after KYC is verified.</p>
        {controls(zones)}
        {shown.length === 0 ? (
          <p className="admin-muted">No reporters found.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Reporter ID</th>
                  <th>Name</th>
                  <th>Mobile</th>
                  <th>Zone</th>
                  <th>KYC</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const [label, tone] = KYC_PILL[r.kycStatus] || KYC_PILL.not_submitted
                  return (
                    <tr key={r.id} className="is-clickable" onClick={() => navigate(`/admin/reporters/${r.id}`)}>
                      <td>{r.id}</td>
                      <td><strong>{r.name}</strong></td>
                      <td>{r.phone}</td>
                      <td>{zoneName(r.zoneId)}</td>
                      <td><span className={`adm-pill is-${tone}`}>{label}</span></td>
                      <td><span className={`adm-pill is-${r.status}`}>{r.status}</span></td>
                      <td>
                        <div className="newsroom-actions">
                          {r.status !== 'approved' && r.kycStatus === 'verified' && (
                            <button type="button" className="admin-btn-secondary" onClick={(e) => setStatus(e, r.id, 'approved')}>
                              Approve
                            </button>
                          )}
                          {r.kycStatus !== 'verified' && r.status !== 'blocked' && (
                            <button type="button" className="admin-btn-secondary" onClick={(e) => { e.stopPropagation(); navigate(`/admin/reporters/${r.id}`) }}>
                              Review KYC
                            </button>
                          )}
                          {r.status !== 'blocked' && (
                            <button type="button" className="admin-btn-ghost" onClick={(e) => setStatus(e, r.id, 'blocked')}>
                              Block
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

export default Reporters
