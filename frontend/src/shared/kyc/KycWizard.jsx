import { useEffect, useMemo, useState } from 'react'
import { STATES } from '../../user/config/regions'
import { EMPTY_KYC, appendKyc, checkStep } from './kycRules'
import { zoneApi } from '../../user/services/zoneApi'
import AddressAutocomplete from './AddressAutocomplete'
import ZonePicker from './ZonePicker'
import './kyc.css'

const KYC_STEPS = [
  { id: 'personal', title: 'Personal details' },
  { id: 'documents', title: 'Aadhaar & PAN' },
  { id: 'bank', title: 'Bank account' },
]

const TODAY = new Date().toISOString().slice(0, 10)
const digitsOnly = (max) => (v) => v.replace(/\D/g, '').slice(0, max)
const upperAlnum = (max) => (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, max)

/**
 * Step-by-step KYC form, same sections as the restaurant / delivery onboarding.
 * `leadingStep` = { id, title, render(form, setField), check(form) } adds a first step
 * (reporters use it for their account). `onSubmit(formData)` must return a promise.
 */
function KycWizard({ leadingStep, initial, submitLabel = 'Submit KYC', onSubmit }) {
  const steps = leadingStep ? [leadingStep, ...KYC_STEPS] : KYC_STEPS
  const [index, setIndex] = useState(0)
  const [form, setForm] = useState(() => ({ ...EMPTY_KYC, ...initial }))
  const [error, setError] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [busy, setBusy] = useState(false)

  const step = steps[index]
  const isLast = index === steps.length - 1
  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))
  const bind = (key, clean) => ({
    value: form[key],
    onChange: (e) => setField(key, clean ? clean(e.target.value) : e.target.value),
  })

  /** A Google Maps suggestion was picked: fill the address fields and the zone for that spot. */
  const pickAddress = async ({ address, city, pincode, state, lat, lng }) => {
    setForm((prev) => ({
      ...prev,
      address: address || prev.address,
      city: city || prev.city,
      pincode: pincode || prev.pincode,
      state: state || prev.state,
    }))
    if (lat == null || lng == null) return
    try {
      const res = await zoneApi.detect(lat, lng)
      if (res.zone) setForm((prev) => ({ ...prev, zoneId: res.zone.id }))
    } catch {
      /* zone can still be picked by hand */
    }
  }

  const problemIn = (s) => (s.check ? s.check(form) : checkStep(s.id, form))

  const next = async (e) => {
    e.preventDefault()
    const problem = problemIn(step)
    if (problem) return setError(problem)
    setError('')
    if (!isLast) {
      setIndex(index + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (!agreed) return setError('Please confirm that the details are correct')
    setBusy(true)
    try {
      await onSubmit(appendKyc(new FormData(), form))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="kyc" onSubmit={next} noValidate>
      <ol className="kyc-steps" aria-label="Steps">
        {steps.map((s, i) => (
          <li key={s.id} className={i === index ? 'is-current' : i < index ? 'is-done' : ''}>
            <span>{i < index ? '✓' : i + 1}</span>
            <small>{s.title}</small>
          </li>
        ))}
      </ol>

      <h2 className="kyc-title">{step.title}</h2>

      {step.render && step.render(form, setField, bind)}

      {step.id === 'personal' && (
        <>
          <DocumentInput label="Profile photo" value={form.profilePhoto} onChange={(f) => setField('profilePhoto', f)} round />
          <Field label="Full name (as on Aadhaar) *">
            <input {...bind('fullName')} autoComplete="name" />
          </Field>
          <Field label="Email">
            <input type="email" {...bind('email')} autoComplete="email" placeholder="Optional" />
          </Field>
          <div className="kyc-row">
            <Field label="Date of birth *">
              <input type="date" {...bind('dob')} max={TODAY} />
            </Field>
            <Field label="Gender *">
              <select {...bind('gender')}>
                <option value="">Select</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </Field>
          </div>
          <Field label="Full address *">
            <AddressAutocomplete
              value={form.address}
              onChange={(text) => setField('address', text)}
              onSelect={pickAddress}
              placeholder="Search area, street or landmark"
            />
          </Field>
          <div className="kyc-row">
            <Field label="City / District *">
              <input {...bind('city')} autoComplete="address-level2" />
            </Field>
            <Field label="Pincode *">
              <input inputMode="numeric" {...bind('pincode', digitsOnly(6))} autoComplete="postal-code" />
            </Field>
          </div>
          <Field label="State *">
            <select {...bind('state')}>
              <option value="">Select state</option>
              {STATES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </Field>
          <ZonePicker value={form.zoneId} onChange={(id) => setField('zoneId', id)} />
        </>
      )}

      {step.id === 'documents' && (
        <>
          <p className="kyc-section">Aadhaar card</p>
          <Field label="Aadhaar number *">
            <input inputMode="numeric" {...bind('aadhaarNumber', digitsOnly(12))} placeholder="12-digit Aadhaar number" />
          </Field>
          <div className="kyc-row">
            <DocumentInput label="Front side *" value={form.aadhaarFront} onChange={(f) => setField('aadhaarFront', f)} />
            <DocumentInput label="Back side *" value={form.aadhaarBack} onChange={(f) => setField('aadhaarBack', f)} />
          </div>

          <p className="kyc-section">PAN card</p>
          <Field label="PAN number *">
            <input {...bind('panNumber', upperAlnum(10))} placeholder="ABCDE1234F" />
          </Field>
          <Field label="Name on PAN *">
            <input {...bind('nameOnPan')} />
          </Field>
          <DocumentInput label="PAN card photo *" value={form.panImage} onChange={(f) => setField('panImage', f)} />
        </>
      )}

      {step.id === 'bank' && (
        <>
          <p className="kyc-hint">Payments for your news will be sent to this account.</p>
          <Field label="Account holder name *">
            <input {...bind('accountHolderName')} />
          </Field>
          <Field label="Account number *">
            <input inputMode="numeric" {...bind('accountNumber', digitsOnly(18))} autoComplete="off" />
          </Field>
          <Field label="Re-enter account number *">
            <input
              inputMode="numeric"
              {...bind('confirmAccountNumber', digitsOnly(18))}
              autoComplete="off"
              onPaste={(e) => e.preventDefault()}
            />
          </Field>
          <div className="kyc-row">
            <Field label="IFSC code *">
              <input {...bind('ifscCode', upperAlnum(11))} placeholder="SBIN0001234" />
            </Field>
            <Field label="Account type *">
              <select {...bind('accountType')}>
                <option value="savings">Savings</option>
                <option value="current">Current</option>
              </select>
            </Field>
          </div>
          <Field label="Bank name *">
            <input {...bind('bankName')} placeholder="e.g. State Bank of India" />
          </Field>
          <DocumentInput
            label="Cancelled cheque / passbook photo *"
            value={form.bankProof}
            onChange={(f) => setField('bankProof', f)}
          />
          <label className="kyc-consent">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>I confirm these details and documents are mine and correct. The admin will verify them.</span>
          </label>
        </>
      )}

      {error && <p className="kyc-error" role="alert">{error}</p>}

      <div className="kyc-actions">
        {index > 0 && (
          <button type="button" className="kyc-ghost-btn" onClick={() => { setError(''); setIndex(index - 1) }}>
            Back
          </button>
        )}
        <button type="submit" className="kyc-primary-btn" disabled={busy}>
          {busy ? 'Submitting...' : isLast ? submitLabel : 'Continue'}
        </button>
      </div>
    </form>
  )
}

export function Field({ label, children }) {
  return (
    <label className="kyc-field">
      <span>{label}</span>
      {children}
    </label>
  )
}

/** Photo / PDF picker with a preview. */
function DocumentInput({ label, value, onChange, round }) {
  const preview = useMemo(() => (value?.type?.startsWith('image/') ? URL.createObjectURL(value) : ''), [value])
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  const pick = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > 5 * 1024 * 1024) return alert('File must be under 5 MB')
    onChange(file)
  }

  return (
    <label className={`kyc-doc ${round ? 'is-round' : ''} ${value ? 'has-file' : ''}`}>
      <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={pick} hidden />
      {preview ? (
        <img src={preview} alt="" />
      ) : (
        <span className="kyc-doc-icon" aria-hidden="true">{value ? '📄' : round ? '👤' : '📷'}</span>
      )}
      <span className="kyc-doc-text">
        <strong>{label}</strong>
        <small>{value ? `${value.name} • tap to change` : 'Tap to upload (JPG, PNG or PDF, max 5 MB)'}</small>
      </span>
    </label>
  )
}

export default KycWizard
