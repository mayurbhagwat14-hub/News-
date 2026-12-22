import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ProfileEditModal from '../../shared/ProfileEditModal'
import KycStatusCard from '../../shared/kyc/KycStatusCard'
import KycWizard from '../../shared/kyc/KycWizard'
import { portalApi } from '../../user/services/portalApi'
import { ReporterHero } from './shared'

function ProfilePage({ data, reload, onLogout }) {
  const { reporter } = data
  const kycVerified = reporter.kycStatus === 'verified'
  const summary = reporter.kycSummary
  const needsKyc = ['rejected', 'not_submitted'].includes(reporter.kycStatus)

  const [profileData, setProfileData] = useState(null)
  const [editing, setEditing] = useState(false)

  const loadProfileReq = useCallback(() => {
    portalApi
      .getProfileRequest()
      .then((res) => setProfileData(res))
      .catch(() => {})
  }, [])

  useEffect(() => {
    loadProfileReq()
  }, [loadProfileReq])

  const reqStatus = profileData?.request

  return (
    <>
      <ReporterHero reporter={reporter}>
        {kycVerified && (
          <div className="rp-kyc-ok">
            <span aria-hidden="true"><i className="fi fi-rr-check" /></span>
            <div>
              <strong>KYC verified</strong>
              <small>Your identity and bank account are verified.</small>
            </div>
          </div>
        )}
      </ReporterHero>

      {reqStatus?.status === 'pending' && (
        <div className="rp-alert" style={{ marginBottom: 12 }}>
          <i className="fi fi-rr-time-fast" style={{ fontSize: 17 }} aria-hidden="true" />
          <div>
            <strong>Profile update pending</strong>
            <small>Admin is reviewing your updated details. Changes apply after approval.</small>
          </div>
        </div>
      )}

      {reqStatus?.status === 'rejected' && (
        <div className="rp-alert" style={{ background: '#fef2f2', borderColor: '#fecaca', color: '#991b1b', marginBottom: 12 }}>
          <i className="fi fi-rr-exclamation" style={{ fontSize: 17 }} aria-hidden="true" />
          <div>
            <strong>Profile update rejected</strong>
            <small>{reqStatus.adminNote || 'Please check your details and submit again.'}</small>
          </div>
        </div>
      )}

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
          <div className="rp-section-head">
            <h3>KYC &amp; Profile details</h3>
            <button
              type="button"
              className="rp-edit-link"
              disabled={reqStatus?.status === 'pending'}
              onClick={() => setEditing(true)}
            >
              <i className="fi fi-rr-edit" /> {reqStatus?.status === 'pending' ? 'Pending Approval' : 'Edit Information'}
            </button>
          </div>
          <div className="rp-list">
            <div className="rp-row"><small>Name</small><strong>{reporter.name}</strong></div>
            <div className="rp-row"><small>Mobile</small><strong>{reporter.phone}</strong></div>
            <div className="rp-row"><small>Aadhaar</small><strong>{summary.aadhaar}</strong></div>
            <div className="rp-row"><small>PAN</small><strong>{summary.pan}</strong></div>
            <div className="rp-row"><small>Bank</small><strong>{summary.bankName}</strong></div>
            <div className="rp-row"><small>Account</small><strong>A/c {summary.bankAccount}</strong></div>
          </div>
        </>
      )}

      <div className="rp-section-head"><h3>More</h3></div>
      <div className="rp-list">
        <Link to="/user/contact" className="rp-row rp-link">
          <span className="rp-row-label"><i className="fi fi-rr-comment-alt" aria-hidden="true" /> Help &amp; contact</span>
          <i className="fi fi-rr-angle-small-right" aria-hidden="true" />
        </Link>
      </div>

      <button type="button" className="rp-logout-btn" onClick={onLogout}>Logout</button>

      {editing && profileData?.profile && (
        <ProfileEditModal
          profile={profileData.profile}
          onSubmit={async (fd) => {
            await portalApi.requestProfileUpdate(fd)
            loadProfileReq()
          }}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  )
}

export default ProfilePage
