import { useEffect, useState } from 'react'
import { zoneApi } from '../user/services/zoneApi'
import './ProfileEditModal.css'

/**
 * Shared Edit Profile & KYC Update Request modal for both User and Reporter.
 * Submitting sends a pending request to Admin; live profile only updates after approval.
 */
function ProfileEditModal({ profile, onSubmit, onClose }) {
  const [zones, setZones] = useState([])
  const [form, setForm] = useState(() => ({
    name: profile?.name || '',
    email: profile?.email || '',
    dob: profile?.dob || '',
    address: profile?.address || '',
    state: profile?.state || '',
    city: profile?.city || '',
    pincode: profile?.pincode || '',
    zoneId: profile?.zoneId || '',
    aadhaarNumber: profile?.aadhaarNumber || '',
    panNumber: profile?.panNumber || '',
    accountHolderName: profile?.accountHolderName || '',
    accountNumber: profile?.accountNumber || '',
    ifscCode: profile?.ifscCode || '',
    bankName: profile?.bankName || '',
    accountType: profile?.accountType || 'savings',
  }))
  const [files, setFiles] = useState({ aadhaarFront: null, aadhaarBack: null, panPhoto: null })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    zoneApi.list().then((r) => setZones(r.zones || [])).catch(() => {})
  }, [])

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => {
        if (v !== undefined && v !== null) fd.append(k, String(v))
      })
      fd.append('fullName', form.name)
      if (files.aadhaarFront) fd.append('aadhaarFront', files.aadhaarFront)
      if (files.aadhaarBack) fd.append('aadhaarBack', files.aadhaarBack)
      if (files.panPhoto) fd.append('panPhoto', files.panPhoto)

      await onSubmit(fd)
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to send update request.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pem-backdrop" onClick={onClose}>
      <div className="pem-modal" onClick={(e) => e.stopPropagation()}>
        <div className="pem-head">
          <div>
            <h3>Edit Profile &amp; KYC</h3>
            <p>Changes will apply after Admin approval.</p>
          </div>
          <button type="button" className="pem-close" onClick={onClose} aria-label="Close">
            <i className="fi fi-rr-cross-small" />
          </button>
        </div>

        {error && <p className="pem-error">{error}</p>}

        <form className="pem-form" onSubmit={handleSubmit}>
          <div className="pem-section">Personal Information</div>
          <div className="pem-grid">
            <label className="pem-field">
              <span>Full Name *</span>
              <input required value={form.name} onChange={set('name')} />
            </label>
            <label className="pem-field">
              <span>Email</span>
              <input type="email" value={form.email} onChange={set('email')} />
            </label>
            <label className="pem-field">
              <span>Date of Birth</span>
              <input type="date" value={form.dob} onChange={set('dob')} />
            </label>
            <label className="pem-field">
              <span>Working Zone</span>
              <select value={form.zoneId} onChange={set('zoneId')}>
                <option value="">Select zone</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>{z.name}</option>
                ))}
              </select>
            </label>
          </div>

          <label className="pem-field">
            <span>Address</span>
            <input value={form.address} onChange={set('address')} />
          </label>

          <div className="pem-grid">
            <label className="pem-field">
              <span>City</span>
              <input value={form.city} onChange={set('city')} />
            </label>
            <label className="pem-field">
              <span>State</span>
              <input value={form.state} onChange={set('state')} />
            </label>
            <label className="pem-field">
              <span>Pincode</span>
              <input value={form.pincode} maxLength={6} onChange={set('pincode')} />
            </label>
          </div>

          <div className="pem-section">KYC Documents</div>
          <div className="pem-grid">
            <label className="pem-field">
              <span>Aadhaar Number</span>
              <input value={form.aadhaarNumber} maxLength={12} onChange={set('aadhaarNumber')} />
            </label>
            <label className="pem-field">
              <span>PAN Number</span>
              <input value={form.panNumber} maxLength={10} onChange={set('panNumber')} />
            </label>
          </div>
          <div className="pem-grid">
            <label className="pem-field">
              <span>Aadhaar Front (optional)</span>
              <input type="file" accept="image/*" onChange={(e) => setFiles((f) => ({ ...f, aadhaarFront: e.target.files?.[0] || null }))} />
            </label>
            <label className="pem-field">
              <span>Aadhaar Back (optional)</span>
              <input type="file" accept="image/*" onChange={(e) => setFiles((f) => ({ ...f, aadhaarBack: e.target.files?.[0] || null }))} />
            </label>
            <label className="pem-field">
              <span>PAN Photo (optional)</span>
              <input type="file" accept="image/*" onChange={(e) => setFiles((f) => ({ ...f, panPhoto: e.target.files?.[0] || null }))} />
            </label>
          </div>

          <div className="pem-section">Bank Account</div>
          <div className="pem-grid">
            <label className="pem-field">
              <span>Account Holder Name</span>
              <input value={form.accountHolderName} onChange={set('accountHolderName')} />
            </label>
            <label className="pem-field">
              <span>Account Number</span>
              <input value={form.accountNumber} onChange={set('accountNumber')} />
            </label>
            <label className="pem-field">
              <span>IFSC Code</span>
              <input value={form.ifscCode} maxLength={11} onChange={set('ifscCode')} />
            </label>
            <label className="pem-field">
              <span>Bank Name</span>
              <input value={form.bankName} onChange={set('bankName')} />
            </label>
            <label className="pem-field">
              <span>Account Type</span>
              <select value={form.accountType} onChange={set('accountType')}>
                <option value="savings">Savings</option>
                <option value="current">Current</option>
              </select>
            </label>
          </div>

          <div className="pem-actions">
            <button type="button" className="pem-btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="pem-btn-primary" disabled={busy}>
              {busy ? 'Sending...' : 'Send for Admin Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ProfileEditModal
