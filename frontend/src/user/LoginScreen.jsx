import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AuthField, AuthShell, AuthSubmit } from '../shared/auth/AuthShell'
import { userAuthApi, userSession } from './services/userAuth'

/** User login (mobile + OTP) and sign up (name + mobile + OTP) at /user/login. */
function LoginScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || '/user/profile'

  const [mode, setMode] = useState('login') // login | signup
  const [step, setStep] = useState('details') // details -> otp
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)

  if (userSession.isLoggedIn()) return <Navigate to={redirectTo} replace />

  const switchMode = (next) => {
    setMode(next)
    setStep('details')
    setOtp('')
    setNotice(null)
  }

  const run = async (task) => {
    setBusy(true)
    setNotice(null)
    try {
      await task()
    } catch (err) {
      setNotice({ text: err.message, error: true })
    } finally {
      setBusy(false)
    }
  }

  const sendOtp = async () => {
    const res = await userAuthApi.sendOtp({ mode, phone, name })
    setStep('otp')
    setOtp('')
    setNotice({ text: res.devOtp ? `${res.message} (Test OTP: ${res.devOtp})` : res.message })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    run(async () => {
      if (step === 'details') return sendOtp()
      const res = await userAuthApi.verifyOtp({ phone, otp })
      userSession.set(res.token, res.user)
      navigate(redirectTo, { replace: true })
    })
  }

  const footer =
    mode === 'login' ? (
      <>
        Don&apos;t have an account?
        <button type="button" className="auth-link" onClick={() => switchMode('signup')}>Sign Up</button>
      </>
    ) : (
      <>
        Already have an account?
        <button type="button" className="auth-link" onClick={() => switchMode('login')}>Login</button>
      </>
    )

  return (
    <AuthShell notice={notice} footer={footer}>
      <form className="auth-form" onSubmit={handleSubmit}>
        {step === 'details' ? (
          <>
            {mode === 'signup' && (
              <AuthField
                icon="user"
                label="Full Name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            )}
            <AuthField
              icon="phone"
              label="Mobile Number"
              required
              type="tel"
              inputMode="numeric"
              pattern="[0-9]{10}"
              maxLength={10}
              title="10-digit mobile number"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              autoComplete="tel-national"
            />
          </>
        ) : (
          <>
            <div className="auth-row">
              <span>OTP sent to <strong>+91 {phone}</strong></span>
              <button type="button" className="auth-link" onClick={() => setStep('details')}>Change</button>
            </div>
            <AuthField
              icon="key"
              label="Enter 4-digit OTP"
              required
              autoFocus
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              autoComplete="one-time-code"
            />
            <div className="auth-row">
              <span>Didn&apos;t get the code?</span>
              <button type="button" className="auth-link" disabled={busy} onClick={() => run(sendOtp)}>
                Resend OTP
              </button>
            </div>
          </>
        )}

        <AuthSubmit busy={busy}>
          {step === 'otp' ? 'Verify & Continue' : mode === 'login' ? 'Send OTP' : 'Sign Up'}
        </AuthSubmit>
      </form>
    </AuthShell>
  )
}

export default LoginScreen
