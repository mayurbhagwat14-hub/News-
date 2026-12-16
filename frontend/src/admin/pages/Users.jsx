import { useEffect, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { adminApi } from '../adminApi'
import { KYC_PILL } from './kycPill'
import PeopleActions from './PeopleActions'
import { usePeopleFilter } from './usePeopleFilter'
import './people.css'

/** /admin/users: app users with their zone, KYC and news count. */
function Users() {
  const navigate = useNavigate()
  const { newsroom } = useOutletContext()
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const { shown, controls } = usePeopleFilter(users || [])

  const load = () =>
    adminApi
      .getUsers()
      .then((res) => setUsers(res.users))
      .catch((err) => setError(err.message))

  useEffect(() => {
    load()
  }, [])

  const zones = newsroom?.zones || []
  const zoneName = (id) => zones.find((z) => z.id === id)?.name || '—'

  return (
    <>
      {error && <div className="admin-banner is-error">{error}</div>}
      <section className="admin-panel">
        <h2>All Users ({users?.length ?? '…'})</h2>
        <p className="admin-muted">
          Users sign up with mobile + OTP. KYC is asked only when they send news for the first time.
        </p>
        {controls(zones)}
        {users && shown.length === 0 && <p className="admin-muted">No users found.</p>}
        {shown.length > 0 && (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Mobile</th>
                  <th>Zone</th>
                  <th>KYC</th>
                  <th>News sent</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((u) => {
                  const [label, tone] = KYC_PILL[u.kycStatus] || KYC_PILL.not_submitted
                  return (
                    <tr key={u.id} className="is-clickable" onClick={() => navigate(`/admin/users/${u.id}`)}>
                      <td><strong>{u.name}</strong></td>
                      <td>{u.phone}</td>
                      <td>{zoneName(u.zoneId)}</td>
                      <td><span className={`adm-pill is-${tone}`}>{label}</span></td>
                      <td>{u.newsCount}</td>
                      <td><span className={`adm-pill is-${u.status}`}>{u.status}</span></td>
                      <td>{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                      <td><PeopleActions kind="users" person={u} onDone={load} /></td>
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

export default Users
