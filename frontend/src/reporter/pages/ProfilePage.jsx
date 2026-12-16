import { Link } from 'react-router-dom'
import { portalApi } from '../../user/services/portalApi'
import KycStatusCard from '../../shared/kyc/KycStatusCard'
import KycWizard from '../../shared/kyc/KycWizard'
import { ReporterHero } from './shared'

function ProfilePage({ data, reload, onLogout }) {
  const { reporter } = data
  const kycVerified = reporter.kycStatus === 'verified'
  const summary = reporter.kycSummary
  const needsKyc = ['rejected', 'not_submitted'].includes(reporter.kycStatus)

  return (
    <>
      <ReporterHero reporter={reporter}>
        {kycVerified && (
          <div className="rp-kyc-ok">
            <span aria-hidden="true">✓</span>
            <div>
              <strong>KYC verified</strong>
              <small>Your identity and bank account are verified.</small>
            </div>
          </div>
        )}
      </ReporterHero>

      {!kycVerified && <KycStatusCard status={reporter.kycStatus} note={reporter.kycNote} summary={summary} />}
      {needsKyc && (
        <div className="portal-card">
          <KycWizard
            initial={{ fullName: reporter.name, zoneId: reporter.zoneId || '' }}
            submitLabel={reporter.kycStatus === 'rejected' ? 'Send KYC again' : 'Submit KYC'}
            onSubmit={async (formData) => {
              await portalApi.resubmitKyc(formData)
              reload()
            }}
          />
        </div>
      )}

      {summary && kycVerified && (
        <>
          <div className="rp-section-head"><h3>KYC details</h3></div>
          <div className="rp-list">
            <div className="rp-row"><small>Aadhaar</small><strong>{summary.aadhaar}</strong></div>
            <div className="rp-row"><small>PAN</small><strong>{summary.pan}</strong></div>
            <div className="rp-row"><small>Bank</small><strong>{summary.bankName}</strong></div>
            <div className="rp-row"><small>Account</small><strong>A/c {summary.bankAccount}</strong></div>
          </div>
        </>
      )}

      <div className="rp-section-head"><h3>More</h3></div>
      <div className="rp-list">
        <Link to="/user/home" className="rp-row rp-link">
          <span>📱 Open news app</span><i aria-hidden="true">›</i>
        </Link>
        <Link to="/user/contact" className="rp-row rp-link">
          <span>💬 Help & contact</span><i aria-hidden="true">›</i>
        </Link>
      </div>

      <button type="button" className="rp-logout-btn" onClick={onLogout}>Logout</button>
    </>
  )
}

export default ProfilePage
