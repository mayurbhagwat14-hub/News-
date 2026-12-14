import { useNavigate } from 'react-router-dom'
import splashLogo from '../../assets/splash-logo.jpg'
import { Skyline, WorldMap } from '../../user/components/SplashArt'
import AuthIcon from './AuthIcon'
import './AuthShell.css'

/**
 * Branded login layout (logo, card, skyline) shared by the user and the reporter
 * login. Each panel has its own route, so there is no user/reporter switch.
 */
export function AuthShell({ notice, footer, children }) {
  const navigate = useNavigate()

  return (
    <main className="auth-screen">
      <WorldMap className="auth-world-map" />

      <button type="button" className="auth-back" onClick={() => navigate(-1)} aria-label="Back">
        <AuthIcon name="back" />
      </button>

      <header className="auth-hero">
        <div className="auth-logo-glow">
          <img src={splashLogo} alt="News logo" className="auth-logo" />
        </div>
        <h1 className="auth-title">News</h1>
        <p className="auth-tagline">Stay Informed, Stay Ahead</p>
        <div className="auth-dots" aria-hidden="true">
          <span /><span className="is-active" /><span />
        </div>
      </header>

      <section className="auth-card">
        {notice && (
          <p className={`auth-notice ${notice.error ? 'is-error' : ''}`} role="status">
            {notice.text}
          </p>
        )}

        {children}

        {footer && <p className="auth-footer">{footer}</p>}
      </section>

      <Skyline className="auth-skyline" />
    </main>
  )
}

/** Rounded input with a leading icon and an optional trailing button. */
export function AuthField({ icon, trailing, label, ...inputProps }) {
  return (
    <label className="auth-field">
      <span className="auth-field-icon"><AuthIcon name={icon} /></span>
      <input aria-label={label} placeholder={label} {...inputProps} />
      {trailing}
    </label>
  )
}

/** Password field with a show / hide toggle. */
export function PasswordField({ show, onToggle, ...props }) {
  return (
    <AuthField
      icon="lock"
      type={show ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          className="auth-field-trailing"
          onClick={onToggle}
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          <AuthIcon name={show ? 'eye' : 'eyeOff'} />
        </button>
      }
      {...props}
    />
  )
}

export function AuthSubmit({ busy, children }) {
  return (
    <button type="submit" className="auth-submit" disabled={busy}>
      <AuthIcon name="login" />
      <span>{busy ? 'Please wait...' : children}</span>
    </button>
  )
}
