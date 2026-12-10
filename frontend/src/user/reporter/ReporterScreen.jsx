import { useCallback, useState } from 'react'
import PortalPage from '../components/PortalPage'
import { reporterSession } from '../services/portalApi'
import ReporterAuth from './ReporterAuth'
import ReporterDashboard from './ReporterDashboard'

/** Reporter Zone (/user/reporter): login / ID creation, then the dashboard. */
function ReporterScreen() {
  const [loggedIn, setLoggedIn] = useState(() => Boolean(reporterSession.get()))

  const logout = useCallback(() => {
    reporterSession.clear()
    setLoggedIn(false)
  }, [])

  return (
    <PortalPage
      title="Reporter Zone"
      action={
        loggedIn && (
          <button type="button" className="retry-btn" onClick={logout}>Logout</button>
        )
      }
    >
      {loggedIn ? (
        <ReporterDashboard onSessionExpired={logout} />
      ) : (
        <ReporterAuth onLogin={() => setLoggedIn(true)} />
      )}
    </PortalPage>
  )
}

export default ReporterScreen
