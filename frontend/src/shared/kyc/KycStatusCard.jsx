import './kyc.css'

const COPY = {
  not_submitted: { icon: '📝', title: 'KYC not submitted', text: 'Complete your KYC to start sending news.' },
  pending: { icon: '⏳', title: 'KYC under review', text: 'Admin is checking your documents. This usually takes 1-2 days.' },
  verified: { icon: '✅', title: 'KYC verified', text: 'Your identity and bank account are verified.' },
  rejected: { icon: '⚠️', title: 'KYC rejected', text: 'Please fix the problem below and submit again.' },
}

/** KYC state for its owner: status, admin note and masked numbers. */
function KycStatusCard({ status = 'not_submitted', note, summary }) {
  const copy = COPY[status] || COPY.not_submitted
  return (
    <div className={`kyc-status is-${status}`}>
      <span className="kyc-status-icon" aria-hidden="true">{copy.icon}</span>
      <div>
        <strong>{copy.title}</strong>
        <p>{copy.text}</p>
        {status === 'rejected' && note && <p className="kyc-status-note">Reason: {note}</p>}
        {summary && status !== 'rejected' && (
          <p className="kyc-status-meta">
            Aadhaar {summary.aadhaar} • PAN {summary.pan} • {summary.bankName} A/c {summary.bankAccount}
          </p>
        )}
      </div>
    </div>
  )
}

export default KycStatusCard
