import { useCallback, useEffect, useState } from 'react'
import { portalApi } from '../user/services/portalApi'
import KycStatusCard from '../shared/kyc/KycStatusCard'
import KycWizard from '../shared/kyc/KycWizard'
import SendNewsForm from '../shared/SendNewsForm'

const TABS = [
  { id: 'send', label: 'Send News' },
  { id: 'news', label: 'My News' },
  { id: 'payments', label: 'Payments' },
]

const formatDate = (iso) => new Date(iso).toLocaleDateString('en-IN')

function ReporterDashboard({ onSessionExpired }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('send')

  const load = useCallback(() => {
    portalApi
      .getDashboard()
      .then((res) => {
        setData(res)
        setError('')
      })
      .catch((err) => {
        if (err.status === 401) onSessionExpired()
        else setError(err.message)
      })
  }, [onSessionExpired])

  useEffect(() => {
    load()
  }, [load])

  if (error) return <p className="portal-msg is-error">{error}</p>
  if (!data) return <p>Loading...</p>

  const { reporter, totals, news, payments } = data

  return (
    <>
      <div className="portal-card">
        <h2>{reporter.name}</h2>
        <p>
          ID: <strong>{reporter.id}</strong>{' '}
          <span className={`portal-status is-${reporter.status}`}>{reporter.status}</span>
        </p>
        <p>Zone: <strong>{reporter.zoneName || 'Not set'}</strong></p>
      </div>

      <KycStatusCard status={reporter.kycStatus} note={reporter.kycNote} summary={reporter.kycSummary} />
      {['rejected', 'not_submitted'].includes(reporter.kycStatus) && (
        <div className="portal-card">
          <KycWizard
            initial={{ fullName: reporter.name, zoneId: reporter.zoneId || '' }}
            submitLabel={reporter.kycStatus === 'rejected' ? 'Send KYC again' : 'Submit KYC'}
            onSubmit={async (formData) => {
              await portalApi.resubmitKyc(formData)
              load()
            }}
          />
        </div>
      )}

      <div className="portal-stats">
        <div><strong>{totals.news}</strong><span>News sent</span></div>
        <div><strong>{totals.views}</strong><span>Views</span></div>
        <div><strong>{totals.likes}</strong><span>Likes</span></div>
        <div><strong>₹{totals.paid}</strong><span>Paid</span></div>
        <div><strong>₹{totals.due}</strong><span>Pending</span></div>
      </div>

      <div className="portal-tabs">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={tab === t.id ? 'is-active' : ''} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'send' &&
        (reporter.status === 'approved' ? (
          <SendNewsForm reporter={reporter} onSent={load} />
        ) : (
          <div className="portal-card">
            <p>
              {reporter.status === 'blocked'
                ? 'Your Reporter ID is blocked. Contact the admin.'
                : reporter.kycStatus === 'verified'
                  ? 'KYC verified. Waiting for admin to approve your Reporter ID.'
                  : 'Admin is checking your KYC. You can send news once your Reporter ID is approved.'}
            </p>
            <button type="button" className="portal-btn is-outline" onClick={load}>Check again</button>
          </div>
        ))}

      {tab === 'news' &&
        (news.length === 0 ? (
          <div className="portal-card"><p>You have not sent any news yet.</p></div>
        ) : (
          news.map((item) => (
            <div key={item.id} className="portal-card">
              <span className={`portal-status is-${item.status}`}>{item.status}</span>
              <h2>{item.title}</h2>
              <p>{formatDate(item.createdAt)} • 👁 {item.views} views • ♥ {item.likes} likes</p>
              {item.adminNote && <p>Admin note: {item.adminNote}</p>}
            </div>
          ))
        ))}

      {tab === 'payments' &&
        (payments.length === 0 ? (
          <div className="portal-card"><p>No payments yet.</p></div>
        ) : (
          payments.map((p) => (
            <div key={p.id} className="portal-card">
              <span className={`portal-status is-${p.status}`}>{p.status}</span>
              <h2>₹{p.amount}</h2>
              <p>{formatDate(p.createdAt)}{p.note && ` • ${p.note}`}</p>
            </div>
          ))
        ))}
    </>
  )
}

export default ReporterDashboard
