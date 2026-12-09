import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminPortal from './admin/AdminPortal'
import HomeScreen from './user/HomeScreen'
import LanguageScreen from './user/LanguageScreen'
import NewsDetailScreen from './user/NewsDetailScreen'
import NewsListScreen from './user/NewsListScreen'
import NotificationsScreen from './user/NotificationsScreen'
import ProfileScreen from './user/ProfileScreen'
import SearchScreen from './user/SearchScreen'
import StartScreen from './user/StartScreen'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/user" replace />} />
        <Route path="/user" element={<StartScreen />} />
        <Route path="/user/language" element={<LanguageScreen />} />
        <Route path="/user/home" element={<HomeScreen />} />
        <Route path="/user/feed" element={<Navigate to="/user/home" replace />} />
        <Route path="/user/news/:id" element={<NewsDetailScreen />} />
        <Route
          path="/user/headlines"
          element={<NewsListScreen title="Top Headlines" type="headlines" />}
        />
        <Route
          path="/user/trending"
          element={<NewsListScreen title="Trending Stories" type="trending" />}
        />
        <Route
          path="/user/shorts"
          element={<NewsListScreen title="News Shorts" type="shorts" showBottomNav />}
        />
        <Route
          path="/user/for-you"
          element={<NewsListScreen title="For You" type="for-you" showBottomNav />}
        />
        <Route path="/user/search" element={<SearchScreen />} />
        <Route path="/user/notifications" element={<NotificationsScreen />} />
        <Route path="/user/profile" element={<ProfileScreen />} />
        <Route path="/admin/*" element={<AdminPortal />} />
        <Route path="*" element={<Navigate to="/user" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
