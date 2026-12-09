import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import LandmarkArt from './components/LandmarkArt'
import { LANGUAGES, getSavedLanguage, saveLanguage } from './config/languages'
import './LanguageScreen.css'

/**
 * Language selection – shown after the splash screen (/user/language).
 * Backend has no language API yet, so the choice is persisted locally only.
 */
function LanguageScreen() {
  const navigate = useNavigate()
  const [selected, setSelected] = useState(getSavedLanguage)

  const handleNext = () => {
    if (!selected) return
    saveLanguage(selected)
    document.documentElement.lang = selected
    navigate('/user/home')
  }

  return (
    <main className="lang-screen">
      <header className="lang-header">
        <h1>Choose your language</h1>
        <p>Pick how you&apos;d like to experience the app</p>
      </header>

      <div className="lang-scroll">
        <div className="lang-grid" role="radiogroup" aria-label="Language">
          {LANGUAGES.map((lang) => {
            const active = lang.code === selected
            return (
              <button
                key={lang.code}
                type="button"
                role="radio"
                aria-checked={active}
                className={`lang-card${active ? ' is-selected' : ''}`}
                style={{ '--bg': lang.bg, '--blob': lang.blob, '--ink': lang.ink }}
                onClick={() => setSelected(lang.code)}
              >
                <span className="lang-radio" aria-hidden="true">
                  {active && (
                    <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </svg>
                  )}
                </span>
                <span className="lang-blob" aria-hidden="true" />
                <LandmarkArt kind={lang.landmark} />
                <span className="lang-native" style={{ fontFamily: `${lang.font}, sans-serif` }} lang={lang.code}>
                  {lang.native}
                </span>
                <span className="lang-name">{lang.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      <footer className="lang-footer">
        <button type="button" className="lang-next" disabled={!selected} onClick={handleNext}>
          Next
        </button>
      </footer>
    </main>
  )
}

export default LanguageScreen
