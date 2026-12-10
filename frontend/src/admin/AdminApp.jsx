import { Navigate, Route, Routes } from 'react-router-dom'
import AdminGate from './AdminGate'
import AdminLayout from './AdminLayout'
import Approvals from './pages/Approvals'
import Dashboard from './pages/Dashboard'
import Epaper from './pages/Epaper'
import Languages from './pages/Languages'
import Messages from './pages/Messages'
import NewsForm from './pages/NewsForm'
import NewsList from './pages/NewsList'
import Notifications from './pages/Notifications'
import Payments from './pages/Payments'
import Reporters from './pages/Reporters'

/** All /admin pages, behind the login. */
function AdminApp() {
  return (
    <AdminGate>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="news" element={<NewsList />} />
          <Route path="news/new" element={<NewsForm key="new" />} />
          <Route path="news/:id/edit" element={<NewsForm key="edit" />} />
          <Route path="approvals" element={<Approvals />} />
          <Route path="reporters" element={<Reporters />} />
          <Route path="payments" element={<Payments />} />
          <Route path="epaper" element={<Epaper />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="languages" element={<Languages />} />
          <Route path="messages" element={<Messages />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </AdminGate>
  )
}

export default AdminApp
