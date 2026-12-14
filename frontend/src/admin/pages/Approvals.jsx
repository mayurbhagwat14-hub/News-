import { Link } from 'react-router-dom'
import { adminApi } from '../adminApi'
import { useNewsroomAction } from './useNewsroomAction'

function Approvals() {
  const { newsroom, error, run } = useNewsroomAction()
  if (!newsroom) return <p className="admin-muted">Loading...</p>

  const { reporters, users = [], zones = [], submissions } = newsroom
  const zoneName = (id) => zones.find((z) => z.id === id)?.name
  /** Who sent it: a reporter or a user (citizen news), with a link to their details. */
  const sender = (s) => {
    const isUser = s.source === 'user'
    const id = isUser ? s.userId : s.reporterId
    const person = (isUser ? users : reporters).find((p) => p.id === id)
    return { isUser, id, name: person?.name || id, kind: isUser ? 'users' : 'reporters' }
  }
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
              {(() => {
                const by = sender(s)
                return (
                  <>
                    <span className={`adm-pill ${by.isUser ? 'is-zone' : ''}`}>{by.isUser ? 'User' : 'Reporter'}</span>{' '}
                    <Link to={`/admin/${by.kind}/${by.id}`}>{by.name}</Link>
                  </>
                )
              })()}{' '}
              • {s.contentType} • {s.filterCategory} • {[s.district, s.state].filter(Boolean).join(', ')}
              {zoneName(s.zoneId) && <> • Zone: <strong>{zoneName(s.zoneId)}</strong></>}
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
              <span>{s.title} • {sender(s).name}{sender(s).isUser && ' (user)'}</span>
              <span className={`adm-pill is-${s.status}`}>{s.status}</span>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}

export default Approvals
