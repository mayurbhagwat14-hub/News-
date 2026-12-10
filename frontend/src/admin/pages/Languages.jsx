import { useCallback, useEffect, useState } from 'react'
import { adminApi } from '../adminApi'

function Languages() {
  const [languages, setLanguages] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(
    () =>
      adminApi
        .getLanguages()
        .then((res) => setLanguages(res.languages || []))
        .catch((err) => setError(err.message)),
    []
  )

  useEffect(() => {
    load()
  }, [load])

  const toggle = async (lang) => {
    setError('')
    try {
      await adminApi.toggleLanguage(lang.code, !lang.enabled)
      await load()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <>
      {error && <div className="admin-banner is-error">{error}</div>}
      {!languages ? (
        <p className="admin-muted">Loading...</p>
      ) : (
        <section className="admin-panel">
          <div className="panel-head">
            <h2>
              App Languages ({languages.filter((l) => l.enabled).length} of {languages.length} ON)
            </h2>
          </div>
          <p className="admin-muted">Turn off a language to hide its news from the app.</p>
          <div className="adm-lang-grid">
            {languages.map((lang) => (
              <div key={lang.code} className={`adm-lang ${lang.enabled ? '' : 'is-off'}`}>
                <div className="adm-lang-info">
                  <strong>{lang.name}</strong>
                  <span>{lang.nativeName} • {lang.articleCount} articles</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={lang.enabled}
                  className={`lang-switch ${lang.enabled ? 'is-on' : ''}`}
                  onClick={() => toggle(lang)}
                >
                  <span className="lang-switch-knob" />
                  <span>{lang.enabled ? 'ON' : 'OFF'}</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

export default Languages
