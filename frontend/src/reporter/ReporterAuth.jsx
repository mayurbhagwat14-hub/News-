import { useState } from 'react'
import { AuthField, AuthShell, AuthSubmit, PasswordField } from '../shared/auth/AuthShell'
import KycWizard, { Field } from '../shared/kyc/KycWizard'
import { portalApi, reporterSession } from '../user/services/portalApi'

/** Reporter login (Reporter ID / mobile + password) and sign up (account + zone + KYC) at /reporter. */
function ReporterAuth({ onLogin }) {
  const [mode, setMode] = useState('login') // login | register
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)

  const switchMode = (next) => {
    setMode(next)
    setNotice(null)
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setBusy(true)
    setNotice(null)
    try {
      const res = await portalApi.login({ loginId, password })
      reporterSession.set(res.token)
      onLogin()
    } catch (err) {
      setNotice({ text: err.message, error: true })
    } finally {
      setBusy(false)
    }
  }

  const handleRegister = async (formData) => {
    const res = await portalApi.register(formData)
    setLoginId(res.reporter.id)
    setPassword('')
    setMode('login')
    setNotice({
      text: `Your Reporter ID is ${res.reporter.id}. Note it down. Admin will verify your KYC, then you can send news.`,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const footer =
    mode === 'login' ? (
      <>
        Don&apos;t have a Reporter ID?
        <button type="button" className="auth-link" onClick={() => switchMode('register')}>Create ID</button>
      </>
    ) : (
      <>
        Already have a Reporter ID?
        <button type="button" className="auth-link" onClick={() => switchMode('login')}>Login</button>
      </>
    )

  return (
    <AuthShell notice={notice} footer={footer}>
      {mode === 'login' ? (
        <form className="auth-form" onSubmit={handleLogin}>
          <AuthField
            icon="id"
            label="Reporter ID or Mobile Number"
            required
            value={loginId}
            onChange={(e) => setLoginId(e.target.value)}
            autoComplete="username"
          />
          <PasswordField
            label="Password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            show={showPassword}
            onToggle={() => setShowPassword((v) => !v)}
            autoComplete="current-password"
          />
          <AuthSubmit busy={busy}>Login</AuthSubmit>
        </form>
      ) : (
        <KycWizard leadingStep={ACCOUNT_STEP} submitLabel="Create Reporter ID" onSubmit={handleRegister} />
      )}
    </AuthShell>
  )
}

/** First signup step: the reporter's login account. */
const ACCOUNT_STEP = {
  id: 'account',
  title: 'Account details',
  check: (f) => {
    if (!/^[A-Za-z .]{2,80}$/.test((f.name || '').trim())) return 'Enter your name (letters only)'
    if (!/^\d{10}$/.test(f.phone || '')) return 'Enter a valid 10-digit mobile number'
    if ((f.password || '').length < 6) return 'Password must be at least 6 characters'
    if (f.password !== f.confirmPassword) return 'Passwords do not match'
    return ''
  },
  render: (form, setField) => (
    <>
      <Field label="Name *">
        <input
          value={form.name || ''}
          onChange={(e) => {
            setField('name', e.target.value)
            setField('fullName', e.target.value)
          }}
          autoComplete="name"
        />
      </Field>
      <Field label="Mobile number *">
        <input
          type="tel"
          inputMode="numeric"
          value={form.phone || ''}
          onChange={(e) => setField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
          autoComplete="tel-national"
          placeholder="10-digit mobile number"
        />
      </Field>
      <Field label="Password *">
        <input
          type="password"
          value={form.password || ''}
          onChange={(e) => setField('password', e.target.value)}
          autoComplete="new-password"
          placeholder="At least 6 characters"
        />
      </Field>
      <Field label="Confirm password *">
        <input
          type="password"
          value={form.confirmPassword || ''}
          onChange={(e) => setField('confirmPassword', e.target.value)}
          autoComplete="new-password"
        />
      </Field>
      <p className="kyc-hint">
        Next you will add your personal details, zone, Aadhaar, PAN and bank account. Keep the documents ready.
      </p>
    </>
  ),
}

export default ReporterAuth
