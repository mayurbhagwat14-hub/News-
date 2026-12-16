import { useCallback, useState } from 'react'
import { reporterSession } from '../user/services/portalApi'
import ReporterAuth from './ReporterAuth'
import ReporterApp from './ReporterApp'

/** Reporter app (/reporter/*): full-screen login / ID creation, then the tabbed app. */
function ReporterScreen() {
  const [loggedIn, setLoggedIn] = useState(() => Boolean(reporterSession.get()))

  const logout = useCallback(() => {
    reporterSession.clear()
    setLoggedIn(false)
  }, [])

  if (!loggedIn) return <ReporterAuth onLogin={() => setLoggedIn(true)} />
  return <ReporterApp onLogout={logout} />
}

export default ReporterScreen
