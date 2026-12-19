import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminApp from './admin/AdminApp'
import AboutScreen from './user/AboutScreen'
import ContactScreen from './user/ContactScreen'
import EpaperScreen from './user/EpaperScreen'
import LocationScreen from './user/LocationScreen'
import ReporterScreen from './reporter/ReporterScreen'
import HomeScreen from './user/HomeScreen'
import LanguageScreen from './user/LanguageScreen'
import NewsDetailScreen from './user/NewsDetailScreen'
import NewsListScreen from './user/NewsListScreen'
import NotificationsScreen from './user/NotificationsScreen'
import ProfileScreen from './user/ProfileScreen'
import LoginScreen from './user/LoginScreen'
import SendNewsScreen from './user/SendNewsScreen'
import WalletScreen from './user/WalletScreen'
import RequireUser from './user/components/RequireUser'
import SavedArticlesScreen from './user/SavedArticlesScreen'
import SearchScreen from './user/SearchScreen'
import ShortsScreen from './user/ShortsScreen'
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
        <Route path="/user/shorts" element={<ShortsScreen />} />
        <Route
          path="/user/for-you"
          element={<NewsListScreen title="For You" type="for-you" showBottomNav />}
        />
        <Route path="/user/search" element={<SearchScreen />} />
        <Route path="/user/notifications" element={<NotificationsScreen />} />
        <Route path="/user/login" element={<LoginScreen />} />
        <Route
          path="/user/send-news"
          element={
            <RequireUser>
              <SendNewsScreen />
            </RequireUser>
          }
        />
        <Route
          path="/user/profile"
          element={
            <RequireUser>
              <ProfileScreen />
            </RequireUser>
          }
        />
        <Route
          path="/user/wallet"
          element={
            <RequireUser>
              <WalletScreen />
            </RequireUser>
          }
        />
        <Route path="/user/saved" element={<SavedArticlesScreen />} />
        <Route path="/user/about" element={<AboutScreen />} />
        <Route path="/user/contact" element={<ContactScreen />} />
        <Route path="/user/epaper" element={<EpaperScreen />} />
        <Route path="/user/location" element={<LocationScreen />} />
        <Route path="/user/reporter" element={<Navigate to="/reporter" replace />} />
        <Route path="/user/videos" element={<NewsListScreen key="videos" title="Video News" type="videos" />} />
        <Route path="/user/stories" element={<NewsListScreen key="stories" title="Story News" type="stories" />} />
        <Route path="/reporter/*" element={<ReporterScreen />} />
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="*" element={<Navigate to="/user" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
