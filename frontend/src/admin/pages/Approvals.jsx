import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminApi } from '../adminApi'
import { useNewsroomAction } from './useNewsroomAction'
import './people.css'
import './approvals.css'

const svg = (children, size = 16) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)
const ICON = {
  view: svg(<><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
  approve: svg(<polyline points="20 6 9 17 4 12" />),
  reject: svg(<><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>),
  search: svg(<><circle cx="11" cy="11" r="7" /><line x1="21" y1="21" x2="16.6" y2="16.6" /></>),
  inbox: svg(<><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z" /></>, 20),
  clock: svg(<><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" /></>, 20),
  done: svg(<><circle cx="12" cy="12" r="9" /><polyline points="8 12 11 15 16 9" /></>, 20),
  ban: svg(<><circle cx="12" cy="12" r="9" /><line x1="8.5" y1="8.5" x2="15.5" y2="15.5" /><line x1="15.5" y1="8.5" x2="8.5" y2="15.5" /></>, 20),
  check: svg(<><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></>, 20),
}

const TABS = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
]
const TYPE_LABEL = { article: 'Article', video: 'Video', story: 'Story' }
const PAGE_SIZE = 10

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'
const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?'
const isYouTube = (url) => /youtu\.?be/i.test(url || '')

/** /admin/approvals: news sent by reporters and users, reviewed before it goes live. */
function Approvals() {
  const { newsroom, error, run } = useNewsroomAction()
  const [tab, setTab] = useState('pending')
  const [query, setQuery] = useState('')
  const [source, setSource] = useState('')
  const [type, setType] = useState('')
  const [zone, setZone] = useState('')
  const [page, setPage] = useState(1)
  const [viewing, setViewing] = useState(null)
  const [dialog, setDialog] = useState(null) // { action: 'approve' | 'reject', item }
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [dialogError, setDialogError] = useState('')
  const [profileRequests, setProfileRequests] = useState([])
  const [reqRejectNote, setReqRejectNote] = useState({})

  const loadProfileRequests = useCallback(() => {
    adminApi
      .getProfileRequests('pending')
      .then((res) => setProfileRequests(res.requests || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    loadProfileRequests()
  }, [loadProfileRequests])

  const handleReviewProfileReq = async (id, action) => {
    const note = reqRejectNote[id] || ''
    if (action === 'reject' && !note.trim()) return
    await adminApi.reviewProfileRequest(id, action, note.trim())
    loadProfileRequests()
  }

  const { reporters = [], users = [], zones = [], submissions = [] } = newsroom || {}

  const rows = useMemo(() => {
    const people = { reporters, users }
    return submissions.map((s) => {
      const isUser = s.source === 'user'
      const kind = isUser ? 'users' : 'reporters'
      const id = isUser ? s.userId : s.reporterId
      const person = people[kind].find((p) => p.id === id)
      return {
        ...s,
        sender: { isUser, kind, id, name: person?.name || id || 'Unknown', phone: person?.phone || '' },
        zoneName: zones.find((z) => z.id === s.zoneId)?.name || '',
      }
    })
  }, [submissions, reporters, users, zones])

  const counts = useMemo(
    () => ({
      pending: rows.filter((r) => r.status === 'pending').length,
      approved: rows.filter((r) => r.status === 'approved').length,
      rejected: rows.filter((r) => r.status === 'rejected').length,
    }),
    [rows]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows
      .filter((r) => r.status === tab)
      .filter((r) => !source || r.source === source)
      .filter((r) => !type || r.contentType === type)
      .filter((r) => !zone || r.zoneId === zone)
      .filter(
        (r) =>
          !q ||
          [r.title, r.sender.name, r.sender.phone, r.district, r.state].some((v) => String(v || '').toLowerCase().includes(q))
      )
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
  }, [rows, tab, source, type, zone, query])

  if (!newsroom) return <p className="admin-muted">Loading...</p>

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)
  const filtersOn = [source, type, zone, query].filter(Boolean).length

  const changeTab = (id) => {
    setTab(id)
    setPage(1)
  }
  const clearFilters = () => {
    setQuery('')
    setSource('')
    setType('')
    setZone('')
    setPage(1)
  }
  const openDialog = (action, item) => {
    setReason('')
    setDialogError('')
    setDialog({ action, item })
  }
  const confirm = async () => {
    const { action, item } = dialog
    if (action === 'reject' && !reason.trim()) return setDialogError('Write the reason for rejection')
    setBusy(true)
    setDialogError('')
    const ok = await run(() => adminApi.reviewSubmission(item.id, action, reason.trim()))
    setBusy(false)
    if (ok) {
      setDialog(null)
      setViewing(null)
    } else {
      setDialogError('Could not update this news. Please try again.')
    }
  }

  const STATS = [
    { id: 'pending', label: 'Waiting for review', value: counts.pending, icon: ICON.clock, tone: 'is-amber' },
    { id: 'approved', label: 'Approved & live', value: counts.approved, icon: ICON.done, tone: 'is-green' },
    { id: 'rejected', label: 'Rejected', value: counts.rejected, icon: ICON.ban, tone: 'is-red' },
    { id: 'total', label: 'Total received', value: rows.length, icon: ICON.inbox, tone: 'is-blue' },
  ]

  return (
    <div className="apv">
      {error && <div className="admin-banner is-error">{error}</div>}

      <div className="apv-stats">
        {STATS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`apv-stat ${s.tone} ${tab === s.id ? 'is-current' : ''}`}
            onClick={() => s.id !== 'total' && changeTab(s.id)}
            disabled={s.id === 'total'}
          >
            <span className="apv-stat-icon">{s.icon}</span>
            <span className="apv-stat-text">
              <strong>{s.value}</strong>
              <small>{s.label}</small>
            </span>
          </button>
        ))}
      </div>

      <section className="apv-card">
        <header className="apv-head">
          <div className="apv-head-icon">{ICON.check}</div>
          <div>
            <h2>News Approvals</h2>
            <p>News sent by reporters and users. Approve to publish it in the app, or reject with a reason.</p>
          </div>
        </header>

        <nav className="apv-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={tab === t.id ? 'is-active' : ''}
              onClick={() => changeTab(t.id)}
            >
              {t.label}
              <span className={`apv-tab-count is-${t.id}`}>{counts[t.id]}</span>
            </button>
          ))}
        </nav>

        <div className="apv-toolbar">
          <label className="apv-search">
            {ICON.search}
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1) }}
              placeholder="Search headline, sender, mobile or place"
            />
          </label>
          <select value={source} onChange={(e) => { setSource(e.target.value); setPage(1) }} aria-label="Sent by">
            <option value="">All senders</option>
            <option value="reporter">Reporters</option>
            <option value="user">Users</option>
          </select>
          <select value={type} onChange={(e) => { setType(e.target.value); setPage(1) }} aria-label="News type">
            <option value="">All types</option>
            <option value="article">Article</option>
            <option value="video">Video</option>
            <option value="story">Story</option>
          </select>
          <select value={zone} onChange={(e) => { setZone(e.target.value); setPage(1) }} aria-label="Zone">
            <option value="">All zones</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>{z.name}</option>
            ))}
          </select>
          {filtersOn > 0 && (
            <button type="button" className="apv-clear" onClick={clearFilters}>Clear filters</button>
          )}
        </div>

        <div className="adm-table-wrap">
          <table className="apv-table">
            <thead>
              <tr>
                <th className="is-num">#</th>
                <th>News</th>
                <th>Sent by</th>
                <th>Location</th>
                <th>Submitted</th>
                <th>Status</th>
                <th className="is-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="apv-empty">
                      <span>{ICON.inbox}</span>
                      <strong>{filtersOn ? 'No news matches these filters' : `No ${tab} news`}</strong>
                      <p>
                        {filtersOn
                          ? 'Try a different search or clear the filters.'
                          : tab === 'pending'
                            ? 'All caught up! New news from reporters and users will appear here.'
                            : 'Reviewed news will be listed here.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                shown.map((s, i) => (
                  <tr key={s.id}>
                    <td className="is-num">{(current - 1) * PAGE_SIZE + i + 1}</td>
                    <td>
                      <button type="button" className="apv-news" onClick={() => setViewing(s)}>
                        {s.imageUrl ? (
                          <img src={s.imageUrl} alt="" loading="lazy" />
                        ) : (
                          <span className="apv-thumb-empty">{s.contentType === 'video' ? '🎬' : '📰'}</span>
                        )}
                        <span className="apv-news-text">
                          <strong title={s.title}>{s.title}</strong>
                          <small>
                            {TYPE_LABEL[s.contentType] || s.contentType} • <span className="apv-cat">{s.filterCategory}</span>
                            {s.videoUrl && ' • 🎥 Video'}
                          </small>
                        </span>
                      </button>
                    </td>
                    <td>
                      <div className="apv-person">
                        <span className={`apv-avatar ${s.sender.isUser ? 'is-user' : ''}`}>{initials(s.sender.name)}</span>
                        <span>
                          <Link to={`/admin/${s.sender.kind}/${s.sender.id}`}>{s.sender.name}</Link>
                          <small>
                            <span className={`apv-src ${s.sender.isUser ? 'is-user' : ''}`}>{s.sender.isUser ? 'User' : 'Reporter'}</span>
                            {s.sender.phone && ` ${s.sender.phone}`}
                          </small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="apv-loc">{[s.district, s.state].filter(Boolean).join(', ') || '—'}</span>
                      {s.zoneName && <small className="apv-sub">Zone: {s.zoneName}</small>}
                    </td>
                    <td className="apv-date">{formatDate(s.createdAt)}</td>
                    <td>
                      <span className={`apv-status is-${s.status}`}>{s.status}</span>
                      {s.status === 'rejected' && s.adminNote && (
                        <small className="apv-reason" title={s.adminNote}>{s.adminNote}</small>
                      )}
                    </td>
                    <td>
                      <div className="row-actions is-center">
                        <button type="button" className="row-act is-view" title="View details" aria-label="View details" onClick={() => setViewing(s)}>
                          {ICON.view}
                        </button>
                        {s.status === 'pending' && (
                          <>
                            <button type="button" className="row-act is-approve" title="Approve & publish" aria-label="Approve" onClick={() => openDialog('approve', s)}>
                              {ICON.approve}
                            </button>
                            <button type="button" className="row-act is-reject" title="Reject" aria-label="Reject" onClick={() => openDialog('reject', s)}>
                              {ICON.reject}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > 0 && (
          <footer className="apv-pager">
            <span>
              Showing {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div>
              <button type="button" disabled={current === 1} onClick={() => setPage(current - 1)}>‹ Prev</button>
              <b>{current} / {pages}</b>
              <button type="button" disabled={current === pages} onClick={() => setPage(current + 1)}>Next ›</button>
            </div>
          </footer>
        )}
      </section>

      {viewing && (
        <div className="adm-dialog-backdrop" onClick={() => setViewing(null)}>
          <div className="adm-dialog apv-view" role="dialog" aria-modal="true" aria-label="News details" onClick={(e) => e.stopPropagation()}>
            <header className="apv-view-head">
              <div>
                <span className={`apv-status is-${viewing.status}`}>{viewing.status}</span>
                {viewing.priority === 'breaking' && <span className="apv-status is-rejected">⚡ Breaking</span>}
                <h3>{viewing.title}</h3>
              </div>
              <button type="button" className="apv-close" onClick={() => setViewing(null)} aria-label="Close">✕</button>
            </header>

            <div className="apv-view-body">
              {viewing.imageUrl && <img className="apv-media" src={viewing.imageUrl} alt="News" />}
              {viewing.videoUrl &&
                (isYouTube(viewing.videoUrl) ? (
                  <a className="apv-video-link" href={viewing.videoUrl} target="_blank" rel="noreferrer">▶️ Open video: {viewing.videoUrl}</a>
                ) : (
                  <video className="apv-media" src={viewing.videoUrl} controls preload="metadata" />
                ))}

              <dl className="apv-meta">
                <div><dt>Sent by</dt><dd>{viewing.sender.name} ({viewing.sender.isUser ? 'User' : 'Reporter'})</dd></div>
                {viewing.sender.phone && <div><dt>Mobile</dt><dd>{viewing.sender.phone}</dd></div>}
                <div><dt>Type</dt><dd>{TYPE_LABEL[viewing.contentType] || viewing.contentType}</dd></div>
                <div><dt>Category</dt><dd className="apv-cat">{viewing.filterCategory}</dd></div>
                <div><dt>Language</dt><dd>{String(viewing.language || '').toUpperCase()}</dd></div>
                <div><dt>Location</dt><dd>{[viewing.locality, viewing.place, viewing.district, viewing.state].filter(Boolean).join(', ') || '—'}</dd></div>
                {viewing.pincode && <div><dt>Pincode</dt><dd>{viewing.pincode}</dd></div>}
                {viewing.eventDate && <div><dt>Happened on</dt><dd>{viewing.eventDate}{viewing.eventTime && ` at ${viewing.eventTime}`}</dd></div>}
                {viewing.newsSource && <div><dt>Source</dt><dd>{viewing.newsSource}{viewing.sourceName && ` — ${viewing.sourceName}`}</dd></div>}
                {viewing.tags?.length > 0 && <div><dt>Tags</dt><dd>{viewing.tags.map((t) => `#${t}`).join(' ')}</dd></div>}
                <div><dt>Zone</dt><dd>{viewing.zoneName || '—'}</dd></div>
                <div><dt>Submitted</dt><dd>{formatDate(viewing.createdAt)}</dd></div>
              </dl>

              {viewing.imageCaption && <p className="apv-note"><b>Photo caption:</b> {viewing.imageCaption}</p>}
              {viewing.summary && (
                <>
                  <h4>Summary</h4>
                  <p className="apv-desc">{viewing.summary}</p>
                </>
              )}
              <h4>News details</h4>
              <p className="apv-desc">{viewing.description}</p>

              {viewing.adminNote && (
                <p className="apv-note"><b>Rejection reason:</b> {viewing.adminNote}</p>
              )}
            </div>

            <footer className="adm-dialog-actions apv-view-foot">
              <Link className="admin-btn-ghost" to={`/admin/${viewing.sender.kind}/${viewing.sender.id}`}>View sender profile</Link>
              {viewing.status === 'pending' && (
                <>
                  <button type="button" className="adm-dialog-confirm is-reject" onClick={() => openDialog('reject', viewing)}>Reject</button>
                  <button type="button" className="adm-dialog-confirm is-approve" onClick={() => openDialog('approve', viewing)}>Approve &amp; Publish</button>
                </>
              )}
            </footer>
          </div>
        </div>
      )}

      {dialog && (
        <div className="adm-dialog-backdrop apv-top" onClick={() => !busy && setDialog(null)}>
          <div className="adm-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3>{dialog.action === 'approve' ? 'Approve & publish news' : 'Reject news'}</h3>
            <p>
              {dialog.action === 'approve' ? (
                <>“{dialog.item.title}” will be published in the app right away.</>
              ) : (
                <>{dialog.item.sender.name} will see this reason for “{dialog.item.title}”.</>
              )}
            </p>
            {dialog.action === 'reject' && (
              <label className="adm-dialog-field">
                <span>Reason for rejection <b>*</b></span>
                <textarea
                  rows="3"
                  autoFocus
                  maxLength={300}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Photo is not clear / details are incomplete"
                />
              </label>
            )}
            {dialogError && <p className="adm-dialog-error">{dialogError}</p>}
            <div className="adm-dialog-actions">
              <button type="button" className="admin-btn-ghost" onClick={() => setDialog(null)} disabled={busy}>Cancel</button>
              <button
                type="button"
                className={`adm-dialog-confirm ${dialog.action === 'approve' ? 'is-approve' : 'is-reject'}`}
                onClick={confirm}
                disabled={busy}
              >
                {busy ? 'Please wait...' : dialog.action === 'approve' ? 'Approve & Publish' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pending Profile & KYC Update Requests (User & Reporter) */}
      {profileRequests.length > 0 && (
        <section className="admin-panel" style={{ marginTop: 18 }}>
          <div className="panel-head">
            <h2>Profile &amp; KYC Update Requests ({profileRequests.length})</h2>
          </div>
          <div className="list-stack" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {profileRequests.map((reqItem) => {
              const ch = reqItem.changes || {}
              const p = ch.kyc?.personal || {}
              const b = ch.kyc?.bank || {}
              return (
                <div key={reqItem.id} className="admin-article-row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div>
                    <strong style={{ textTransform: 'capitalize' }}>
                      [{reqItem.ownerType}] {reqItem.ownerName} → {ch.name}
                    </strong>
                    <p className="admin-art-meta">
                      {p.city || ch.district}, {p.state || ch.state} • {p.email || ch.email} • Bank: {b.bankName || '—'}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      placeholder="Rejection reason..."
                      value={reqRejectNote[reqItem.id] || ''}
                      onChange={(e) => setReqRejectNote((prev) => ({ ...prev, [reqItem.id]: e.target.value }))}
                      style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #d5e0f2', fontSize: '0.8rem' }}
                    />
                    <button
                      type="button"
                      className="admin-btn-primary"
                      onClick={() => handleReviewProfileReq(reqItem.id, 'approve')}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="admin-btn-secondary"
                      onClick={() => handleReviewProfileReq(reqItem.id, 'reject')}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}

export default Approvals
