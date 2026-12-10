import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { adminApi } from '../adminApi'
import Icon from '../icons'

function Dashboard() {
  const { newsroom } = useOutletContext()
  const [stats, setStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    adminApi
      .getStats()
      .then(setStats)
      .catch((err) => setError(err.message))
  }, [])

  if (error) return <div className="admin-banner is-error">{error}</div>
  if (!stats || !newsroom) return <p className="admin-muted">Loading dashboard...</p>

  const { reporters, submissions, payments, epapers, messages } = newsroom
  const pending = submissions.filter((s) => s.status === 'pending')
  const newReporters = reporters.filter((r) => r.status === 'pending')
  const total = (status) =>
    payments.filter((p) => p.status === status).reduce((sum, p) => sum + p.amount, 0)

  const metrics = [
    ['Total news', stats.totalArticles, `${stats.breakingCount} breaking`, 'news', '/admin/news'],
    ['Total views', stats.totalViews.toLocaleString('en-IN'), 'Across all news', 'eye', '/admin/news'],
    ['Pending approvals', pending.length, 'Reporter news to review', 'check', '/admin/approvals'],
    ['Reporters', reporters.length, `${newReporters.length} waiting for approval`, 'users', '/admin/reporters'],
    ['Paid to reporters', `₹${total('paid')}`, `₹${total('pending')} pending`, 'rupee', '/admin/payments'],
    ['E-paper editions', epapers.length, 'Published', 'paper', '/admin/epaper'],
    ['Contact messages', messages.length, 'From app users', 'mail', '/admin/messages'],
    ['Active languages', `${stats.enabledLanguagesCount}/${stats.totalLanguagesCount}`, 'Shown in the app', 'globe', '/admin/languages'],
  ]

  return (
    <>
      <div className="adm-hero">
        <div>
          <h2>Overview</h2>
          <p>News, reporters and payments at a glance.</p>
        </div>
        <Link to="/admin/news/new" className="admin-link-btn">Publish news</Link>
      </div>

      <div className="adm-metrics">
        {metrics.map(([title, value, helper, icon, path]) => (
          <Link key={title} to={path} className="adm-metric">
            <div>
              <small>{title}</small>
              <strong>{value}</strong>
              <em>{helper}</em>
            </div>
            <span className="adm-metric-icon"><Icon name={icon} size={20} /></span>
          </Link>
        ))}
      </div>

      <div className="adm-columns">
        <section className="admin-panel">
          <div className="panel-head">
            <h2>News waiting for approval</h2>
            <Link to="/admin/approvals">View all</Link>
          </div>
          {pending.length === 0 && <p className="admin-muted">Nothing to review.</p>}
          {pending.slice(0, 5).map((s) => (
            <div key={s.id} className="newsroom-row">
              <span>{s.title}</span>
              <span className="adm-pill">{s.contentType}</span>
            </div>
          ))}
        </section>

        <section className="admin-panel">
          <div className="panel-head">
            <h2>New reporter requests</h2>
            <Link to="/admin/reporters">View all</Link>
          </div>
          {newReporters.length === 0 && <p className="admin-muted">No new requests.</p>}
          {newReporters.slice(0, 5).map((r) => (
            <div key={r.id} className="newsroom-row">
              <span><strong>{r.name}</strong> • {r.id}</span>
              <span>{[r.district, r.state].filter(Boolean).join(', ')}</span>
            </div>
          ))}
        </section>
      </div>
    </>
  )
}

export default Dashboard
