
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
              ? <Navigate to="/user-dashboard/search" replace />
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

        {/* Peta khusus pengguna yang sudah login */}
        <Route
          path="/user-dashboard/search"
          element={
            currentUser?.role === 'user'
              ? <SearchPage isDark={isDark} toggleTheme={toggleTheme} />
              : <Navigate to={currentUser ? dashboardPath : '/login'} replace />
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
              ? <OwnerDashboard />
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
