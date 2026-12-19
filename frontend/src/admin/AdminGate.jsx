import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import appLogo from '../assets/splash-logo.jpg'
import { adminApi, adminSession } from './adminApi'
import Icon from './icons'
import './AdminGate.css'

const REMEMBER_KEY = 'news.adminRememberEmail'

/** Shows the login page until the admin has a valid session. */
function AdminGate({ children }) {
  const [loggedIn, setLoggedIn] = useState(() => Boolean(adminSession.get()))
  const [email, setEmail] = useState(() => localStorage.getItem(REMEMBER_KEY) || '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem(REMEMBER_KEY)))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const onLogout = () => setLoggedIn(false)
    window.addEventListener('admin-logout', onLogout)
    return () => window.removeEventListener('admin-logout', onLogout)
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { token } = await adminApi.login(email.trim(), password)
      if (remember) localStorage.setItem(REMEMBER_KEY, email.trim())
      else localStorage.removeItem(REMEMBER_KEY)
      adminSession.set(token, email.trim())
      setPassword('')
      setLoggedIn(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (loggedIn) return children

  return (
    <main className="alog">
      <section className="alog-showcase">
        <div className="alog-brand">
          <img src={appLogo} alt="" />
          <div>
            <strong>News</strong>
            <span>Admin portal</span>
          </div>
        </div>

        <div>
          <h1>Newsroom management</h1>
          <p>
            Manage news, reporters, wallet payouts, e-paper and app notifications from one place.
          </p>
        </div>

        <p className="alog-note">
          <Icon name="shield" size={16} /> Authorised staff only
        </p>
      </section>

      <section className="alog-panel">
        <Link to="/user/home" className="alog-back">
          <Icon name="left" size={14} /> Back to App
        </Link>

        <form className="alog-form" onSubmit={handleSubmit}>
          <img src={appLogo} alt="News" className="alog-logo" />
          <h2>Sign in</h2>
          <p>Use your admin email and password.</p>

          {error && <p className="alog-error" role="alert">{error}</p>}

          <label>
            <span>Email Address</span>
            <input
              type="email"
              required
              autoFocus
              autoComplete="username"
              placeholder="admin@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            <span>Password</span>
            <div className="alog-password">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                <Icon name="eye" />
              </button>
            </div>
          </label>

          <label className="alog-remember">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Remember my email
          </label>

          <button type="submit" className="alog-submit" disabled={busy}>
            {busy ? 'Signing in...' : 'Sign in'}
          </button>

          <p className="alog-reporter">
            Are you a reporter? <Link to="/reporter">Reporter Login</Link>
          </p>
        </form>

        <p className="alog-foot">News Admin Console</p>
      </section>
    </main>
  )
}

export default AdminGate
