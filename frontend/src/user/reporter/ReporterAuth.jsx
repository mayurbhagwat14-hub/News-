import { useState } from 'react'
import RegionFields from '../components/RegionFields'
import { portalApi, reporterSession } from '../services/portalApi'

const EMPTY = { name: '', phone: '', email: '', password: '', loginId: '', state: '', district: '' }

function ReporterAuth({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setNotice(null)
    try {
      if (mode === 'login') {
        const res = await portalApi.login({ loginId: form.loginId, password: form.password })
        reporterSession.set(res.token)
        onLogin()
        return
      }
      const res = await portalApi.register(form)
      setForm({ ...EMPTY, loginId: res.reporter.id })
      setMode('login')
      setNotice({
        text: `Your Reporter ID is ${res.reporter.id}. Note it down. You can send news after admin approval.`,
      })
    } catch (err) {
      setNotice({ text: err.message, error: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="portal-tabs">
        <button type="button" className={mode === 'login' ? 'is-active' : ''} onClick={() => setMode('login')}>
          Login
        </button>
        <button type="button" className={mode === 'register' ? 'is-active' : ''} onClick={() => setMode('register')}>
          Create Reporter ID
        </button>
      </div>

      {notice && <p className={`portal-msg ${notice.error ? 'is-error' : ''}`}>{notice.text}</p>}

      <form className="portal-card portal-form" onSubmit={handleSubmit}>
        {mode === 'login' ? (
          <label className="portal-field">
            <span>Reporter ID or mobile number</span>
            <input required value={form.loginId} onChange={set('loginId')} autoComplete="username" />
          </label>
        ) : (
          <>
            <label className="portal-field">
              <span>Full name</span>
              <input required value={form.name} onChange={set('name')} />
            </label>
            <label className="portal-field">
              <span>Mobile number</span>
              <input required type="tel" inputMode="numeric" value={form.phone} onChange={set('phone')} />
            </label>
            <label className="portal-field">
              <span>Email (optional)</span>
              <input type="email" value={form.email} onChange={set('email')} />
            </label>
            <RegionFields
              state={form.state}
              district={form.district}
              onChange={(region) => setForm({ ...form, ...region })}
            />
          </>
        )}
        <label className="portal-field">
          <span>Password</span>
          <input
            required
            type="password"
            minLength={6}
            value={form.password}
            onChange={set('password')}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </label>
        <button type="submit" className="portal-btn" disabled={busy}>
          {busy ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create Reporter ID'}
        </button>
      </form>
    </>
  )
}

export default ReporterAuth
