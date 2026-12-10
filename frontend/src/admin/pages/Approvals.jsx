import { adminApi } from '../adminApi'
import { useNewsroomAction } from './useNewsroomAction'

function Approvals() {
  const { newsroom, error, run } = useNewsroomAction()
  if (!newsroom) return <p className="admin-muted">Loading...</p>

  const { reporters, submissions } = newsroom
  const reporterName = (id) => reporters.find((r) => r.id === id)?.name || id
  const pending = submissions.filter((s) => s.status === 'pending')
  const reviewed = submissions.filter((s) => s.status !== 'pending')

  return (
    <div className="adm-narrow">
      {error && <div className="admin-banner is-error">{error}</div>}

      <section className="admin-panel admin-lang-panel">
        <h2>Waiting for Approval ({pending.length})</h2>
        {pending.length === 0 && <p className="admin-muted">Nothing to review.</p>}
        {pending.map((s) => (
          <div key={s.id} className="newsroom-row is-stacked">
            <strong>{s.title}</strong>
            <span className="admin-muted">
              {reporterName(s.reporterId)} ({s.reporterId}) • {s.contentType} • {s.filterCategory} •{' '}
              {[s.district, s.state].filter(Boolean).join(', ')}
            </span>
            <p>{s.description}</p>
            {s.imageUrl && <a href={s.imageUrl} target="_blank" rel="noreferrer">View photo</a>}
            {s.videoUrl && <a href={s.videoUrl} target="_blank" rel="noreferrer">View video</a>}
            <div className="newsroom-actions">
              <button type="button" className="admin-btn-primary" onClick={() => run(() => adminApi.reviewSubmission(s.id, 'approve'))}>
                Approve &amp; Publish
              </button>
              <button type="button" className="admin-btn-ghost" onClick={() => run(() => adminApi.reviewSubmission(s.id, 'reject'))}>
                Reject
              </button>
            </div>
          </div>
        ))}
      </section>

      {reviewed.length > 0 && (
        <section className="admin-panel">
          <h2>Already Reviewed</h2>
          {reviewed.map((s) => (
            <div key={s.id} className="newsroom-row">
              <span>{s.title} • {reporterName(s.reporterId)}</span>
              <span className={`adm-pill is-${s.status}`}>{s.status}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}

export default Approvals
