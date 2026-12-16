import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminApi } from '../adminApi'

const svg = (children) => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)
const ICONS = {
  view: svg(<><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
  approve: svg(<polyline points="20 6 9 17 4 12" />),
  reject: svg(<><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>),
  block: svg(<><circle cx="12" cy="12" r="9" /><line x1="5.6" y1="5.6" x2="18.4" y2="18.4" /></>),
  unblock: svg(<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 7.8-1.2" /></>),
}

/**
 * What the admin can do with one user / reporter right now.
 * Approve = verify KYC (and, for a reporter, approve the Reporter ID as well).
 */
function actionsFor(kind, p) {
  const isReporter = kind === 'reporters'
  const blocked = p.status === 'blocked'
  const kycPending = p.kycStatus === 'pending'
  const idPending = isReporter && p.kycStatus === 'verified' && p.status === 'pending'
  return {
    approve: !blocked && (kycPending || idPending),
    reject: !blocked && kycPending,
    block: !blocked,
    unblock: blocked,
  }
}

/** Icon buttons (View / Approve / Reject / Block) for a row, with confirm and reason dialogs. */
function PeopleActions({ kind, person, onDone }) {
  const navigate = useNavigate()
  const [dialog, setDialog] = useState(null) // 'approve' | 'reject' | 'block' | 'unblock'
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const can = actionsFor(kind, person)
  const isReporter = kind === 'reporters'
  const label = isReporter ? 'reporter' : 'user'

  const open = (e, which) => {
    e.stopPropagation()
    setReason('')
    setError('')
    setDialog(which)
  }
  const close = () => !busy && setDialog(null)

  const confirm = async () => {
    if (dialog === 'reject' && !reason.trim()) return setError('Write the reason for rejection')
    setBusy(true)
    setError('')
    try {
      if (dialog === 'approve') {
        if (person.kycStatus === 'pending') await adminApi.reviewKyc(kind, person.id, 'verify')
        if (isReporter && person.status !== 'approved') await adminApi.setPersonStatus(kind, person.id, 'approved')
      } else if (dialog === 'reject') {
        await adminApi.reviewKyc(kind, person.id, 'reject', reason.trim())
      } else if (dialog === 'block') {
        await adminApi.setPersonStatus(kind, person.id, 'blocked')
      } else if (dialog === 'unblock') {
        const status = isReporter ? (person.kycStatus === 'verified' ? 'approved' : 'pending') : 'active'
        await adminApi.setPersonStatus(kind, person.id, status)
      }
      setDialog(null)
      await onDone?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const COPY = {
    approve: {
      title: isReporter ? 'Approve reporter' : 'Approve KYC',
      text: isReporter
        ? `Verify ${person.name}'s KYC and activate Reporter ID ${person.id}? They can then send news and get paid.`
        : `Verify ${person.name}'s KYC? They can then send news from the app.`,
      button: 'Approve',
      tone: 'is-approve',
    },
    reject: {
      title: 'Reject KYC',
      text: `${person.name} will see this reason and can submit the KYC again.`,
      button: 'Reject',
      tone: 'is-reject',
    },
    block: {
      title: `Block ${label}`,
      text: `${person.name} will be logged out and cannot use the app until you unblock them.`,
      button: 'Block',
      tone: 'is-reject',
    },
    unblock: {
      title: `Unblock ${label}`,
      text: `Allow ${person.name} to use the app again?`,
      button: 'Unblock',
      tone: 'is-approve',
    },
  }
  const copy = dialog && COPY[dialog]

  return (
    <>
      <div className="row-actions" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="row-act is-view" title="View details" aria-label="View details"
          onClick={() => navigate(`/admin/${kind}/${person.id}`)}>
          {ICONS.view}
        </button>
        {can.approve && (
          <button type="button" className="row-act is-approve" title="Approve" aria-label="Approve" onClick={(e) => open(e, 'approve')}>
            {ICONS.approve}
          </button>
        )}
        {can.reject && (
          <button type="button" className="row-act is-reject" title="Reject KYC" aria-label="Reject KYC" onClick={(e) => open(e, 'reject')}>
            {ICONS.reject}
          </button>
        )}
        {can.block && (
          <button type="button" className="row-act is-block" title="Block" aria-label="Block" onClick={(e) => open(e, 'block')}>
            {ICONS.block}
          </button>
        )}
        {can.unblock && (
          <button type="button" className="row-act is-unblock" title="Unblock" aria-label="Unblock" onClick={(e) => open(e, 'unblock')}>
            {ICONS.unblock}
          </button>
        )}
      </div>

      {copy && (
        <div className="adm-dialog-backdrop" onClick={(e) => { e.stopPropagation(); close() }}>
          <div className="adm-dialog" role="dialog" aria-modal="true" aria-label={copy.title} onClick={(e) => e.stopPropagation()}>
            <h3>{copy.title}</h3>
            <p>{copy.text}</p>
            {dialog === 'reject' && (
              <label className="adm-dialog-field">
                <span>Reason for rejection <b>*</b></span>
                <textarea
                  rows="3"
                  autoFocus
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Aadhaar photo is blurry, please upload a clear photo"
                  maxLength={300}
                />
              </label>
            )}
            {error && <p className="adm-dialog-error">{error}</p>}
            <div className="adm-dialog-actions">
              <button type="button" className="admin-btn-ghost" onClick={close} disabled={busy}>Cancel</button>
              <button type="button" className={`adm-dialog-confirm ${copy.tone}`} onClick={confirm} disabled={busy}>
                {busy ? 'Please wait...' : copy.button}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default PeopleActions
