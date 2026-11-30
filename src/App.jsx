
import { useState, useEffect } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import SearchPage from './pages/SearchPage'
import UserDashboard from './pages/UserDashboard'
import UserProfilePage from './pages/UserProfilePage'
import OwnerDashboard from './pages/OwnerDashboard'
import PaymentPage from './pages/PaymentPage'

function App() {
  const [isDark, setIsDark] = useState(() => {
    return localStorage.getItem('theme') === 'dark'
  })

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('currentUser'))
    } catch {
      return null
    }
  })

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    localStorage.setItem('theme', isDark ? 'dark' : 'light')
  }, [isDark])

  useEffect(() => {
    const syncUser = () => {
      try {
        setCurrentUser(
          JSON.parse(localStorage.getItem('currentUser'))
        )
      } catch {
        setCurrentUser(null)
      }
    }

    window.addEventListener('storage', syncUser)
    window.addEventListener('parkirTemuAuthChanged', syncUser)

    return () => {
      window.removeEventListener('storage', syncUser)
      window.removeEventListener('parkirTemuAuthChanged', syncUser)
    }
  }, [])

  const toggleTheme = () => {
    setIsDark((previous) => !previous)
  }

  const dashboardPath =
    currentUser?.role === 'operator'
      ? '/owner-dashboard'
      : '/user-dashboard'

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            currentUser
              ? <Navigate to={dashboardPath} replace />
              : <HomePage isDark={isDark} toggleTheme={toggleTheme} />
          }
        />

        <Route
          path="/login"
          element={
            currentUser
              ? <Navigate to={dashboardPath} replace />
              : <LoginPage />
          }
        />

        <Route
          path="/register"
          element={
            currentUser
              ? <Navigate to={dashboardPath} replace />
              : <RegisterPage />
          }
        />

        {/* Pencarian untuk tamu */}
        <Route
          path="/search"
          element={
            currentUser?.role === 'user'
              ? <Navigate to="/user-dashboard/bookings" replace />
              : currentUser?.role === 'operator'
                ? <Navigate to="/owner-dashboard" replace />
                : <SearchPage isDark={isDark} toggleTheme={toggleTheme} />
          }
        />

        {/* Dashboard pengguna */}
        <Route
          path="/user-dashboard"
          element={
            currentUser?.role === 'user'
              ? <UserDashboard />
              : <Navigate to={currentUser ? dashboardPath : '/login'} replace />
          }
        />

        {/* Booking pengguna dengan peta lokasi parkir */}
        <Route
          path="/user-dashboard/bookings"
          element={
            currentUser?.role === 'user'
              ? <SearchPage isDark={isDark} toggleTheme={toggleTheme} />
              : <Navigate to={currentUser ? dashboardPath : '/login'} replace />
          }
        />

        {/* Riwayat pembayaran dan karcis */}
        <Route
          path="/user-dashboard/profile"
          element={
            currentUser?.role === 'user'
              ? <UserProfilePage isDark={isDark} toggleTheme={toggleTheme} />
              : <Navigate to={currentUser ? dashboardPath : '/login'} replace />
          }
        />

        {/* Alihkan rute pencarian lama ke halaman booking */}
        <Route
          path="/user-dashboard/search"
          element={
            <Navigate
              to={currentUser?.role === 'user' ? '/user-dashboard/bookings' : currentUser ? dashboardPath : '/login'}
              replace
            />
          }
        />

        {/* Pembayaran hanya dapat dilakukan oleh pengguna yang sudah login */}
        <Route
          path="/payment"
          element={
            currentUser?.role === 'user'
              ? <PaymentPage />
              : <Navigate to={currentUser ? dashboardPath : '/login'} replace />
          }
        />

        {/* Dashboard pengelola */}
        <Route
          path="/owner-dashboard"
          element={
            currentUser?.role === 'operator'
              ? <OwnerDashboard page="overview" />
              : <Navigate to={currentUser ? dashboardPath : '/login'} replace />
          }
        />
        <Route
          path="/owner-dashboard/locations"
          element={
            currentUser?.role === 'operator'
              ? <OwnerDashboard page="locations" />
              : <Navigate to={currentUser ? dashboardPath : '/login'} replace />
          }
        />
        <Route
          path="/owner-dashboard/bookings"
          element={
            currentUser?.role === 'operator'
              ? <OwnerDashboard page="bookings" />
              : <Navigate to={currentUser ? dashboardPath : '/login'} replace />
          }
        />
        <Route
          path="/owner-dashboard/history"
          element={
            currentUser?.role === 'operator'
              ? <OwnerDashboard page="history" />
              : <Navigate to={currentUser ? dashboardPath : '/login'} replace />
          }
        />
        <Route
          path="/owner-dashboard/profile"
          element={
            currentUser?.role === 'operator'
              ? <OwnerDashboard page="profile" isDark={isDark} toggleTheme={toggleTheme} />
              : <Navigate to={currentUser ? dashboardPath : '/login'} replace />
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
