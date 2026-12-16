import { Link } from 'react-router-dom'
import SendNewsForm from '../../shared/SendNewsForm'

function UploadPage({ data, reload }) {
  const { reporter } = data

  if (reporter.status === 'approved') return <SendNewsForm reporter={reporter} onSent={reload} />

  const blocked = reporter.status === 'blocked'
  const kycVerified = reporter.kycStatus === 'verified'
  const needsKyc = ['rejected', 'not_submitted'].includes(reporter.kycStatus)

  return (
    <div className="portal-card rp-notice">
      <span aria-hidden="true">{blocked ? '🚫' : needsKyc ? '📝' : '⏳'}</span>
      <strong>{blocked ? 'Reporter ID blocked' : needsKyc ? 'KYC needed' : 'Waiting for approval'}</strong>
      <p>
        {blocked
          ? 'Your Reporter ID is blocked. Contact the admin.'
          : needsKyc
            ? 'Complete your KYC from the Profile tab to start uploading news.'
            : kycVerified
              ? 'KYC verified. Waiting for admin to approve your Reporter ID.'
              : 'Admin is checking your KYC. You can upload news once your Reporter ID is approved.'}
      </p>
      {needsKyc ? (
        <Link to="/reporter/profile" className="portal-btn">Go to KYC</Link>
      ) : (
        <button type="button" className="portal-btn is-outline" onClick={reload}>Check again</button>
      )}
    </div>
  )
}

export default UploadPage
