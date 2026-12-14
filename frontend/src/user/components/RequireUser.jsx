import { Navigate, useLocation } from 'react-router-dom'
import { userSession } from '../services/userAuth'

/** Sends logged-out users to /user/login, then back here after login. */
function RequireUser({ children }) {
  const location = useLocation()
  if (!userSession.isLoggedIn()) {
    return <Navigate to="/user/login" replace state={{ from: location.pathname }} />
  }
  return children
}

export default RequireUser
