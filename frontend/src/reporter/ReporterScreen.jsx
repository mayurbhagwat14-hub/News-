import { useCallback, useState } from 'react'
import PortalPage from '../user/components/PortalPage'
import { reporterSession } from '../user/services/portalApi'
import ReporterAuth from './ReporterAuth'
import ReporterDashboard from './ReporterDashboard'

/** Reporter panel (/reporter): full-screen login / ID creation, then the dashboard. */
function ReporterScreen() {
  const [loggedIn, setLoggedIn] = useState(() => Boolean(reporterSession.get()))

  const logout = useCallback(() => {
    reporterSession.clear()
    setLoggedIn(false)
  }, [])

  if (!loggedIn) return <ReporterAuth onLogin={() => setLoggedIn(true)} />

  return (
    <PortalPage
      title="Reporter Zone"
      action={<button type="button" className="retry-btn" onClick={logout}>Logout</button>}
    >
      <ReporterDashboard onSessionExpired={logout} />
    </PortalPage>
  )
}

export default ReporterScreen
