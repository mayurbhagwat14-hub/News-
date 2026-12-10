import { adminApi } from '../adminApi'
import { useNewsroomAction } from './useNewsroomAction'

function Reporters() {
  const { newsroom, error, run } = useNewsroomAction()
  if (!newsroom) return <p className="admin-muted">Loading...</p>

  const { reporters } = newsroom
  const setStatus = (id, status) => run(() => adminApi.setReporterStatus(id, status))

  return (
    <>
      {error && <div className="admin-banner is-error">{error}</div>}
      <section className="admin-panel">
        <h2>All Reporters ({reporters.length})</h2>
        {reporters.length === 0 ? (
          <p className="admin-muted">No reporters registered yet.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Reporter ID</th>
                  <th>Name</th>
                  <th>Mobile</th>
                  <th>Area</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {reporters.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td>{r.name}</td>
                    <td>{r.phone}</td>
                    <td>{[r.district, r.state].filter(Boolean).join(', ') || '—'}</td>
                    <td><span className={`adm-pill is-${r.status}`}>{r.status}</span></td>
                    <td>
                      <div className="newsroom-actions">
                        {r.status !== 'approved' && (
                          <button type="button" className="admin-btn-secondary" onClick={() => setStatus(r.id, 'approved')}>
                            Approve
                          </button>
                        )}
                        {r.status !== 'blocked' && (
                          <button type="button" className="admin-btn-ghost" onClick={() => setStatus(r.id, 'blocked')}>
                            Block
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}

export default Reporters
