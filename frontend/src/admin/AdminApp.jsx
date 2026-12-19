import { Navigate, Route, Routes } from 'react-router-dom'
import AdminGate from './AdminGate'
import AdminLayout from './AdminLayout'
import Approvals from './pages/Approvals'
import Comments from './pages/Comments'
import Dashboard from './pages/Dashboard'
import Epaper from './pages/Epaper'
import Languages from './pages/Languages'
import Messages from './pages/Messages'
import NewsForm from './pages/NewsForm'
import NewsList from './pages/NewsList'
import Notifications from './pages/Notifications'
import Payments from './pages/Payments'
import PersonDetail from './pages/PersonDetail'
import Reporters from './pages/Reporters'
import Users from './pages/Users'
import ZoneForm from './pages/zones/ZoneForm'
import ZoneSetup from './pages/zones/ZoneSetup'
import ZonesMap from './pages/zones/ZonesMap'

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
          <Route path="comments" element={<Comments />} />
          <Route path="reporters" element={<Reporters />} />
          <Route path="reporters/:id" element={<PersonDetail key="reporters" kind="reporters" />} />
          <Route path="users" element={<Users />} />
          <Route path="users/:id" element={<PersonDetail key="users" kind="users" />} />
          <Route path="zones" element={<ZoneSetup />} />
          <Route path="zones/new" element={<ZoneForm key="new" />} />
          <Route path="zones/map" element={<ZonesMap />} />
          <Route path="zones/:id" element={<ZonesMap />} />
          <Route path="zones/:id/edit" element={<ZoneForm key="edit" />} />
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
