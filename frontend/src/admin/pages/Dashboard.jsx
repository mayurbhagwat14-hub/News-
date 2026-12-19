import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { adminApi } from '../adminApi'
import Icon from '../icons'

const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

/** One coloured stat tile (same style as the DoorDish admin overview). */
function MetricCard({ title, value, helper, icon, tone, path }) {
  const navigate = useNavigate()
  return (
    <button type="button" className={`ops-card is-${tone}`} onClick={() => path && navigate(path)}>
      <span className="ops-card-text">
        <small>{title}</small>
        <strong>{value}</strong>
        <em>{helper}</em>
      </span>
      <span className="ops-card-icon"><Icon name={icon} size={20} /></span>
      <span className="ops-card-arrow" aria-hidden="true">↗</span>
    </button>
  )
}

function Dashboard() {
  const { newsroom } = useOutletContext()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')
  const [zone, setZone] = useState('')

  useEffect(() => {
    adminApi
      .getStats()
      .then(setStats)
      .catch((err) => setError(err.message))
  }, [])

  const data = useMemo(() => {
    if (!newsroom) return null
    const inZone = (x) => !zone || x.zoneId === zone
    const reporters = (newsroom.reporters || []).filter(inZone)
    const users = (newsroom.users || []).filter(inZone)
    const submissions = (newsroom.submissions || []).filter(inZone)
    const withdrawals = newsroom.withdrawalTotals || { paid: {}, pending: {} }
    return {
      reporters,
      users,
      submissions,
      pending: submissions.filter((s) => s.status === 'pending'),
      approved: submissions.filter((s) => s.status === 'approved').length,
      rejected: submissions.filter((s) => s.status === 'rejected').length,
      reporterRequests: reporters.filter((r) => r.status === 'pending' || r.kycStatus === 'pending'),
      activeReporters: reporters.filter((r) => r.status === 'approved').length,
      userKycPending: users.filter((u) => u.kycStatus === 'pending').length,
      verifiedUsers: users.filter((u) => u.kycStatus === 'verified').length,
      paid: withdrawals.paid.amount || 0,
      unpaid: withdrawals.pending.amount || 0,
      unpaidCount: withdrawals.pending.count || 0,
      zones: newsroom.zones || [],
      activeZones: (newsroom.zones || []).filter((z) => z.isActive !== false).length,
      epapers: (newsroom.epapers || []).length,
      messages: (newsroom.messages || []).length,
    }
  }, [newsroom, zone])

  if (error) return <div className="admin-banner is-error">{error}</div>
  if (!stats || !data) return <p className="admin-muted">Loading dashboard...</p>

  const metrics = [
    { title: 'Total news', value: stats.totalArticles, helper: `${stats.breakingCount} breaking stories live`, icon: 'news', tone: 'emerald', path: '/admin/news' },
    { title: 'Total views', value: Number(stats.totalViews || 0).toLocaleString('en-IN'), helper: 'Across all published news', icon: 'eye', tone: 'indigo', path: '/admin/news' },
    { title: 'News pending approval', value: data.pending.length, helper: 'Waiting for your review', icon: 'check', tone: 'amber', path: '/admin/approvals' },
    { title: 'Approved news', value: data.approved, helper: `${data.rejected} rejected so far`, icon: 'shield', tone: 'green', path: '/admin/approvals' },
    { title: 'Total reporters', value: data.reporters.length, helper: `${data.activeReporters} with active Reporter ID`, icon: 'users', tone: 'blue', path: '/admin/reporters' },
    { title: 'Reporter requests pending', value: data.reporterRequests.length, helper: 'KYC / ID awaiting approval', icon: 'user', tone: 'orange', path: '/admin/reporters' },
    { title: 'Total users', value: data.users.length, helper: `${data.verifiedUsers} KYC verified`, icon: 'user', tone: 'sky', path: '/admin/users' },
    { title: 'User KYC pending', value: data.userKycPending, helper: 'Awaiting verification', icon: 'shield', tone: 'yellow', path: '/admin/users' },
    { title: 'Paid out', value: rupees(data.paid), helper: 'Withdrawals paid to users & reporters', icon: 'rupee', tone: 'teal', path: '/admin/payments' },
    { title: 'Withdrawals pending', value: rupees(data.unpaid), helper: `${data.unpaidCount} request(s) waiting`, icon: 'rupee', tone: 'rose', path: '/admin/payments' },
    { title: 'Active zones', value: `${data.activeZones}/${data.zones.length}`, helper: 'Service areas live', icon: 'pin', tone: 'violet', path: '/admin/zones' },
    { title: 'E-paper editions', value: data.epapers, helper: 'Published editions', icon: 'paper', tone: 'slate', path: '/admin/epaper' },
    { title: 'Active languages', value: `${stats.enabledLanguagesCount}/${stats.totalLanguagesCount}`, helper: 'Shown in the app', icon: 'globe', tone: 'cyan', path: '/admin/languages' },
    { title: 'Contact messages', value: data.messages, helper: 'From app users', icon: 'mail', tone: 'pink', path: '/admin/messages' },
    { title: 'Total submissions', value: data.submissions.length, helper: 'News received from the field', icon: 'paper', tone: 'lime', path: '/admin/approvals' },
    { title: 'Breaking news', value: stats.breakingCount, helper: 'Marked as breaking', icon: 'bell', tone: 'red', path: '/admin/news' },
  ]

  return (
    <div className="ops">
      <section className="ops-shell">
        <header className="ops-head">
          <div>
            <p className="ops-eyebrow">Admin Overview</p>
            <h2>Newsroom Command</h2>
          </div>
          <div className="ops-head-actions">
            <select value={zone} onChange={(e) => setZone(e.target.value)} aria-label="Zone">
              <option value="">All zones</option>
              {data.zones.map((z) => (
                <option key={z.id} value={z.id}>{z.name}</option>
              ))}
            </select>
            <Link to="/admin/news/new" className="ops-primary">
              <Icon name="add" size={16} /> Publish news
            </Link>
          </div>
        </header>

        <div className="ops-grid">
          {metrics.map((m) => (
            <MetricCard key={m.title} {...m} />
          ))}
        </div>
      </section>

      <div className="ops-columns">
        <section className="ops-panel">
          <div className="ops-panel-head">
            <div>
              <p className="ops-eyebrow">Review queue</p>
              <h3>News waiting for approval</h3>
            </div>
            <Link to="/admin/approvals">View all →</Link>
          </div>
          {data.pending.length === 0 ? (
            <p className="ops-empty">All caught up. Nothing to review.</p>
          ) : (
            data.pending.slice(0, 5).map((s) => (
              <Link key={s.id} to="/admin/approvals" className="ops-row">
                <span className="ops-row-dot is-amber" />
                <span className="ops-row-text">
                  <strong>{s.title}</strong>
                  <small>{[s.district, s.state].filter(Boolean).join(', ') || '—'} • {s.source === 'user' ? 'User' : 'Reporter'}</small>
                </span>
                <span className="ops-tag">{s.contentType}</span>
              </Link>
            ))
          )}
        </section>

        <section className="ops-panel">
          <div className="ops-panel-head">
            <div>
              <p className="ops-eyebrow">Onboarding</p>
              <h3>New reporter requests</h3>
            </div>
            <Link to="/admin/reporters">View all →</Link>
          </div>
          {data.reporterRequests.length === 0 ? (
            <p className="ops-empty">No new requests.</p>
          ) : (
            data.reporterRequests.slice(0, 5).map((r) => (
              <Link key={r.id} to={`/admin/reporters/${r.id}`} className="ops-row">
                <span className="ops-avatar">{(r.name || '?').slice(0, 2).toUpperCase()}</span>
                <span className="ops-row-text">
                  <strong>{r.name}</strong>
                  <small>{r.id} • {[r.district, r.state].filter(Boolean).join(', ') || '—'}</small>
                </span>
                <span className="ops-tag is-orange">{r.kycStatus === 'pending' ? 'KYC pending' : 'ID pending'}</span>
              </Link>
            ))
          )}
        </section>
      </div>
    </div>
  )
}

export default Dashboard
