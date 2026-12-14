import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { adminApi } from '../adminApi'
import { KYC_PILL } from './kycPill'
import './people.css'

const DOCS = [
  ['profilePhoto', 'Profile photo'],
  ['aadhaarFront', 'Aadhaar front'],
  ['aadhaarBack', 'Aadhaar back'],
  ['panImage', 'PAN card'],
  ['bankProof', 'Cheque / passbook'],
]


const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : '—')

/** /admin/users/:id and /admin/reporters/:id: everything about one person, with KYC review. */
function PersonDetail({ kind }) {
  const { id } = useParams()
  const { newsroom, reloadNewsroom } = useOutletContext()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [rejectNote, setRejectNote] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(
    () =>
      adminApi
        .getPerson(kind, id)
        .then(setData)
        .catch((err) => setError(err.message)),
    [kind, id]
  )

  useEffect(() => {
    load()
  }, [load])

  const run = async (action, done) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await action()
      await Promise.all([load(), reloadNewsroom()])
      if (done) setNotice(done)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (error && !data) return <div className="admin-banner is-error">{error}</div>
  if (!data) return <p className="admin-muted">Loading...</p>

  const { person, submissions } = data
  const kyc = person.kyc
  const zones = newsroom?.zones || []
  const zoneName = zones.find((z) => z.id === person.zoneId)?.name
  const isReporter = kind === 'reporters'
  const [kycLabel, kycTone] = KYC_PILL[person.kycStatus] || KYC_PILL.not_submitted

  return (
    <div className="person">
      <Link to={`/admin/${kind}`} className="admin-btn-ghost person-back">← All {isReporter ? 'reporters' : 'users'}</Link>

      {error && <div className="admin-banner is-error">{error}</div>}
      {notice && <div className="admin-banner">{notice}</div>}

      <section className="admin-panel person-hero">
        <KycImage name={kyc?.documents?.profilePhoto} className="person-avatar" fallback={person.name?.[0]} />
        <div className="person-hero-text">
          <h2>{kyc?.personal?.fullName || person.name}</h2>
          <p>
            {isReporter && <><strong>{person.id}</strong> • </>}+91 {person.phone} • Joined {formatDate(person.createdAt)}
          </p>
          <div className="person-pills">
            <span className={`adm-pill is-${person.status === 'active' ? 'approved' : person.status}`}>{person.status}</span>
            <span className={`adm-pill is-${kycTone}`}>{kycLabel}</span>
            <span className="adm-pill is-zone">Zone: {zoneName || 'not set'}</span>
          </div>
        </div>
        <div className="person-actions">
          {isReporter && person.status !== 'approved' && (
            <button
              type="button"
              className="admin-btn-primary"
              disabled={busy || person.kycStatus !== 'verified'}
              title={person.kycStatus !== 'verified' ? 'Verify KYC first' : ''}
              onClick={() => run(() => adminApi.setPersonStatus(kind, id, 'approved'), 'Reporter ID approved.')}
            >
              Approve Reporter ID
            </button>
          )}
          {!isReporter && person.status === 'blocked' && (
            <button type="button" className="admin-btn-secondary" disabled={busy} onClick={() => run(() => adminApi.setPersonStatus(kind, id, 'active'), 'User unblocked.')}>
              Unblock
            </button>
          )}
          {person.status !== 'blocked' && (
            <button
              type="button"
              className="admin-btn-danger"
              disabled={busy}
              onClick={() => window.confirm(`Block ${person.name}? They will be logged out.`) && run(() => adminApi.setPersonStatus(kind, id, 'blocked'), 'Blocked.')}
            >
              Block
            </button>
          )}
        </div>
      </section>

      <section className="admin-panel">
        <h2>Zone</h2>
        <div className="person-zone">
          <select
            value={person.zoneId || ''}
            disabled={busy}
            onChange={(e) => e.target.value && run(() => adminApi.setPersonZone(kind, id, e.target.value), 'Zone updated.')}
          >
            <option value="">Not set</option>
            {zones.filter((z) => z.isActive || z.id === person.zoneId).map((z) => (
              <option key={z.id} value={z.id}>{z.name}</option>
            ))}
          </select>
          {person.zoneId && <Link to={`/admin/zones/${person.zoneId}`}>View zone on map</Link>}
        </div>
      </section>

      {!kyc ? (
        <section className="admin-panel">
          <h2>KYC</h2>
          <p className="admin-muted">
            {isReporter ? 'No KYC on record.' : 'This user has not sent news yet, so KYC was not asked.'}
          </p>
        </section>
      ) : (
        <>
          <div className="person-grid">
            <InfoCard
              title="Personal details"
              rows={[
                ['Full name', kyc.personal.fullName],
                ['Email', kyc.personal.email],
                ['Date of birth', kyc.personal.dob],
                ['Gender', kyc.personal.gender],
                ['Address', kyc.personal.address],
                ['City / District', kyc.personal.city],
                ['State', kyc.personal.state],
                ['Pincode', kyc.personal.pincode],
              ]}
            />
            <InfoCard
              title="Identity"
              rows={[
                ['Aadhaar number', kyc.aadhaar.number?.replace(/(\d{4})(?=\d)/g, '$1 ')],
                ['PAN number', kyc.pan.number],
                ['Name on PAN', kyc.pan.nameOnPan],
                ['Submitted on', formatDate(kyc.submittedAt)],
              ]}
            />
            <InfoCard
              title="Bank account"
              rows={[
                ['Account holder', kyc.bank.accountHolderName],
                ['Account number', kyc.bank.accountNumber],
                ['IFSC', kyc.bank.ifscCode],
                ['Bank', kyc.bank.bankName],
                ['Account type', kyc.bank.accountType],
              ]}
            />
          </div>

          <section className="admin-panel">
            <h2>Documents</h2>
            <div className="person-docs">
              {DOCS.map(([key, label]) => (
                <figure key={key}>
                  <KycImage name={kyc.documents?.[key]} openable />
                  <figcaption>{label}</figcaption>
                </figure>
              ))}
            </div>
          </section>

          <section className="admin-panel">
            <h2>KYC review</h2>
            {person.kycStatus === 'rejected' && person.kycNote && (
              <p className="admin-muted">Last rejection reason: {person.kycNote}</p>
            )}
            {person.kycStatus === 'verified' ? (
              <p className="admin-muted">KYC is verified. You can still reject it if something is wrong.</p>
            ) : (
              <p className="admin-muted">Check that the name, Aadhaar, PAN and bank details match the documents.</p>
            )}
            <div className="person-review">
              {person.kycStatus !== 'verified' && (
                <button type="button" className="admin-btn-primary" disabled={busy} onClick={() => run(() => adminApi.reviewKyc(kind, id, 'verify'), 'KYC verified.')}>
                  Verify KYC
                </button>
              )}
              {person.kycStatus !== 'rejected' && (
                <>
                  <input
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    placeholder="Reason for rejection (shown to them)"
                    maxLength={300}
                  />
                  <button
                    type="button"
                    className="admin-btn-danger"
                    disabled={busy || !rejectNote.trim()}
                    onClick={() =>
                      run(() => adminApi.reviewKyc(kind, id, 'reject', rejectNote), 'KYC rejected. They can submit again.').then(() =>
                        setRejectNote('')
                      )
                    }
                  >
                    Reject KYC
                  </button>
                </>
              )}
            </div>
          </section>
        </>
      )}

      <section className="admin-panel">
        <h2>News sent ({submissions.length})</h2>
        {submissions.length === 0 && <p className="admin-muted">No news sent yet.</p>}
        {submissions.map((s) => (
          <div key={s.id} className="newsroom-row">
            <span>{s.title} <span className="admin-muted">• {formatDate(s.createdAt)}</span></span>
            <span className={`adm-pill is-${s.status}`}>{s.status}</span>
          </div>
        ))}
      </section>
    </div>
  )
}

function InfoCard({ title, rows }) {
  return (
    <section className="admin-panel">
      <h2>{title}</h2>
      <dl className="person-info">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** A KYC document, fetched with the admin token. */
function KycImage({ name, className = 'person-doc', fallback = '—', openable }) {
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  const isPdf = name?.endsWith('.pdf')

  useEffect(() => {
    if (!name) return undefined
    let objectUrl = ''
    let cancelled = false
    adminApi
      .getKycFileUrl(name)
      .then((u) => {
        objectUrl = u
        if (!cancelled) setUrl(u)
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [name])

  if (!name || failed) return <span className={`${className} is-empty`}>{name ? 'Missing' : fallback}</span>
  if (!url) return <span className={`${className} is-empty`}>…</span>
  const content = isPdf ? <span className={`${className} is-empty`}>PDF</span> : <img src={url} alt="" className={className} />
  return openable ? (
    <a href={url} target="_blank" rel="noreferrer" title="Open full size">{content}</a>
  ) : (
    content
  )
}

export default PersonDetail
