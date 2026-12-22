import { useCallback, useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { portalApi } from '../user/services/portalApi'
import ReporterNav, { NAV_TABS } from './ReporterNav'
import DashboardPage from './pages/DashboardPage'
import UploadPage from './pages/UploadPage'
import MyNewsPage from './pages/MyNewsPage'
import ProfilePage from './pages/ProfilePage'
import WalletPage from './pages/WalletPage'
import '../user/HomeScreen.css'
import '../user/Portal.css'
import './Reporter.css'

/** Shell of the reporter app: loads the dashboard data once and shares it with every tab. */
function ReporterApp({ onLogout }) {
  const { pathname } = useLocation()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const reload = useCallback(() => {
    return portalApi
      .getDashboard()
      .then((res) => {
        setData(res)
        setError('')
      })
      .catch((err) => {
        if (err.status === 401) onLogout()
        else setError(err.message)
      })
  }, [onLogout])

  useEffect(() => {
    reload()
  }, [reload])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const current = NAV_TABS.find((t) => t.path === pathname) || NAV_TABS[0]

  let body
  if (error) {
    body = (
      <div className="sn-empty">
        <span aria-hidden="true">📡</span>
        <strong>Could not load</strong>
        <p>{error}</p>
        <button type="button" className="portal-btn" onClick={reload}>Try again</button>
      </div>
    )
  } else if (!data) {
    body = (
      <div className="rp-loading" aria-busy="true">
        <div className="rp-skel" style={{ height: 150 }} />
        <div className="rp-skel" style={{ height: 70 }} />
        <div className="rp-skel" style={{ height: 80 }} />
      </div>
    )
  } else {
    const props = { data, reload }
    body = (
      <Routes>
        <Route index element={<DashboardPage {...props} />} />
        <Route path="upload" element={<UploadPage {...props} />} />
        <Route path="news" element={<MyNewsPage {...props} />} />
        <Route path="wallet" element={<WalletPage onLogout={onLogout} />} />
        <Route path="profile" element={<ProfilePage {...props} onLogout={onLogout} />} />
        <Route path="*" element={<Navigate to="/reporter" replace />} />
      </Routes>
    )
  }

  return (
    <div className="rp-shell">
      <header className="rp-header">
        <div className="rp-brand" aria-hidden="true">
          <i className="fi fi-rr-microphone" style={{ fontSize: 17, lineHeight: 1 }} />
        </div>
        <div className="rp-header-text">
          <small>Reporter</small>
          <h1>{current.title}</h1>
        </div>
      </header>
      <main className="rp-main">{body}</main>
      <ReporterNav />
    </div>
  )
}

export default ReporterApp
