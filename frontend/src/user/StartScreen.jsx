import { useNavigate } from 'react-router-dom'
import splashLogo from '../assets/splash-logo.jpg'
import { Skyline, WorldMap } from './components/SplashArt'
import './StartScreen.css'

/**
 * Mobile Splash / Welcome screen for the News app (/user).
 */
function StartScreen() {
  const navigate = useNavigate()

  return (
    <main className="splash-screen">
      {/* Subtle upper world map pattern */}
      <WorldMap />

      {/* Upper-middle hero: Logo + App Name + Tagline */}
      <section className="splash-hero">
        <div className="splash-logo-glow">
          <img
            src={splashLogo}
            alt="News Global Logo"
            className="splash-logo"
          />
        </div>

        <h1 className="splash-title">News</h1>
        <p className="splash-tagline">
          Stay Informed,
          <br />
          Stay Ahead
        </p>
      </section>

      {/* Bottom architectural skyline + CTA */}
      <section className="splash-bottom">
        <Skyline />

        <div className="splash-cta-wrap">
          <button
            type="button"
            className="splash-cta"
            onClick={() => navigate('/user/language')}
          >
            Let&apos;s Get Started <span aria-hidden="true">→</span>
          </button>
        </div>

        <button
          type="button"
          className="splash-reporter"
          onClick={() => navigate('/reporter')}
        >
          Are you a reporter? <strong>Reporter Login</strong>
        </button>
      </section>
    </main>
  )
}

export default StartScreen
