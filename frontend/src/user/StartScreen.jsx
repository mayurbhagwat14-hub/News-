import { useNavigate } from 'react-router-dom'
import splashLogo from '../assets/splash-logo.jpg'
import './StartScreen.css'

/**
 * Mobile Splash / Welcome screen for the News app (/user).
 */
function StartScreen() {
  const navigate = useNavigate()

  return (
    <main className="splash-screen">
      {/* Subtle upper world map pattern */}
      <svg
        className="splash-world-map"
        viewBox="0 0 400 220"
        fill="none"
        aria-hidden="true"
        preserveAspectRatio="xMidYMin slice"
      >
        <g fill="currentColor">
          {/* North America */}
          <path d="M42 48c12-10 34-14 52-6 10 4 18 14 14 25-4 10-16 12-22 21-5 8-3 18-10 24-8 6-18-2-24-10-8-11-18-23-16-38 1-6 3-12 6-16z" />
          <path d="M98 24c10-5 24-4 30 4 5 7-2 16-11 18-9 2-20-2-23-10-2-5 0-10 4-12z" />
          {/* South America */}
          <path d="M95 124c11-4 24 3 29 14 6 13 2 29-7 41-6 8-14 19-22 15-7-3-7-15-9-24-2-12-5-26 1-37 2-4 5-7 8-9z" />
          {/* Europe */}
          <path d="M188 42c11-7 28-8 38 1 6 5 4 14-3 18-8 5-20 4-29 2-7-2-13-9-9-16 1-2 2-4 3-5z" />
          {/* Africa */}
          <path d="M186 76c14-6 32-3 42 9 8 10 10 25 4 38-5 12-11 26-22 30-9 3-17-6-20-16-4-12-11-23-12-36-1-10 1-21 8-25z" />
          {/* Asia */}
          <path d="M236 36c24-10 54-12 78-2 15 6 29 18 27 34-2 14-16 22-29 26-15 5-31 7-46 2-12-4-24-12-32-23-6-9-9-23-1-32 1-2 2-4 3-5z" />
          <path d="M278 102c8-2 17 2 20 9 3 7-3 16-11 16-7 0-14-6-14-14 0-5 2-9 5-11z" />
          {/* Australia */}
          <path d="M312 138c11-5 26-2 32 8 6 9 2 22-7 27-9 5-22 3-28-6-5-7-5-19 2-26 0-1 1-2 1-3z" />
        </g>
        <pattern id="mapDots" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="currentColor" opacity="0.55" />
        </pattern>
        <rect width="400" height="220" fill="url(#mapDots)" opacity="0.22" />
      </svg>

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
        <svg
          className="splash-skyline"
          viewBox="0 0 400 140"
          fill="none"
          aria-hidden="true"
          preserveAspectRatio="xMidYMax meet"
        >
          <defs>
            <linearGradient id="skylineBody" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7faaf0" stopOpacity="0.58" />
              <stop offset="68%" stopColor="#9ec1f7" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#ebf3ff" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="skylineBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#b7d2fa" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#ebf3ff" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Soft distant hills / mist layer */}
          <path
            d="M0 105 Q35 78 72 95 T148 82 T228 84 T312 78 T400 96 L400 140 L0 140 Z"
            fill="url(#skylineBack)"
          />

          {/* Main Global Landmarks */}
          <g fill="url(#skylineBody)">
            {/* Far-left Statue / Column */}
            <rect x="8" y="102" width="11" height="38" />
            <rect x="10" y="96" width="7" height="6" />
            <path d="M13.5 76 L16 96 L11 96 Z" />

            {/* Big Ben (Elizabeth Tower) */}
            <rect x="26" y="42" width="16" height="98" />
            <rect x="24" y="40" width="20" height="4" rx="1" />
            <path d="M27 40 L34 14 L41 40 Z" />
            <rect x="33.3" y="8" width="1.4" height="7" />
            <circle cx="34" cy="54" r="4.5" fill="#eef5ff" opacity="0.78" />
            <rect x="29" y="65" width="2.5" height="12" rx="1" fill="#eef5ff" opacity="0.45" />
            <rect x="33" y="65" width="2.5" height="12" rx="1" fill="#eef5ff" opacity="0.45" />
            <rect x="37" y="65" width="2.5" height="12" rx="1" fill="#eef5ff" opacity="0.45" />

            {/* Slender Minaret / Tower */}
            <rect x="49" y="64" width="8" height="76" />
            <rect x="47.5" y="62" width="11" height="3" />
            <path d="M50 62 L53 48 L56 62 Z" />

            {/* Left-Center Domed Pavilion (Taj / Mosque style) */}
            <rect x="65" y="92" width="58" height="48" />
            <rect x="62" y="89" width="64" height="4" rx="1" />
            {/* Side chhatris */}
            <rect x="70" y="79" width="8" height="10" />
            <path d="M69 79 C69 73, 79 73, 79 79 Z" />
            <rect x="110" y="79" width="8" height="10" />
            <path d="M109 79 C109 73, 119 73, 119 79 Z" />
            {/* Main onion dome */}
            <path d="M81 89 C81 67, 107 67, 107 89 Z" />
            <rect x="93.2" y="61" width="1.6" height="8" />
            {/* Pavilion arches */}
            <path d="M88 140 V110 C88 101, 100 101, 100 110 V140 Z" fill="#eef5ff" opacity="0.55" />
            <path d="M72 140 V116 C72 110, 80 110, 80 116 V140 Z" fill="#eef5ff" opacity="0.45" />
            <path d="M108 140 V116 C108 110, 116 110, 116 116 V140 Z" fill="#eef5ff" opacity="0.45" />

            {/* Center Triumphal Arch (India Gate / Arc de Triomphe) */}
            <path d="M142 56 H248 V140 H216 V99 C216 82, 174 82, 174 99 V140 H142 Z" />
            <rect x="136" y="50" width="118" height="7" rx="1" />
            <rect x="148" y="43" width="94" height="7" rx="1" />
            <rect x="164" y="38" width="62" height="5" rx="1" />
            {/* Subtle side niches */}
            <path d="M153 116 V94 C153 89, 163 89, 163 94 V116 Z" fill="#eef5ff" opacity="0.48" />
            <path d="M227 116 V94 C227 89, 237 89, 237 94 V116 Z" fill="#eef5ff" opacity="0.48" />

            {/* Right-Center Ornate Palace with Flag */}
            <rect x="258" y="88" width="58" height="52" />
            <rect x="255" y="84" width="64" height="4" rx="1" />
            <path d="M272 84 C272 64, 302 64, 302 84 Z" />
            <rect x="286.2" y="50" width="1.6" height="16" />
            <path d="M288 50 L300 54 L288 58 Z" />
            {/* Colonnade windows */}
            <path d="M266 130 V106 C266 101, 274 101, 274 106 V130 Z" fill="#eef5ff" opacity="0.48" />
            <path d="M283 130 V106 C283 101, 291 101, 291 106 V130 Z" fill="#eef5ff" opacity="0.48" />
            <path d="M300 130 V106 C300 101, 308 101, 308 106 V130 Z" fill="#eef5ff" opacity="0.48" />

            {/* Far-Right Eiffel Tower */}
            <path d="M356 14 L360 14 L363 46 L369 88 L385 140 H369 C366 119, 350 119, 347 140 H331 L347 88 L353 46 Z" />
            <rect x="357.3" y="5" width="1.4" height="10" />
            <rect x="348" y="64" width="20" height="4" rx="1" />
            <rect x="342" y="92" width="32" height="4.5" rx="1" />
            {/* Tower inner cutout */}
            <path d="M354 68 L362 68 L365 92 L351 92 Z" fill="#eef5ff" opacity="0.52" />
          </g>
        </svg>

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
          onClick={() => navigate('/user/reporter')}
        >
          Are you a reporter? <strong>Reporter Login</strong>
        </button>
      </section>
    </main>
  )
}

export default StartScreen
