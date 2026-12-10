import { useNavigate } from 'react-router-dom'
import '../HomeScreen.css'
import '../SubScreens.css'
import '../Portal.css'

/** Header with back button shared by the portal screens. */
function PortalPage({ title, action, children }) {
  const navigate = useNavigate()
  return (
    <div className="sub-shell">
      <header className="sub-header">
        <button type="button" className="sub-back-btn" onClick={() => navigate(-1)} aria-label="Back">
          ←
        </button>
        <h1 className="sub-title">{title}</h1>
        {action}
      </header>
      <main className="sub-content portal-content">{children}</main>
    </div>
  )
}

export default PortalPage
