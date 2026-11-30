
import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'

export default function Navbar({ isDark, toggleTheme }) {
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(null)

  useEffect(() => {
    const checkUser = () => {
      try {
        setCurrentUser(
          JSON.parse(localStorage.getItem('currentUser'))
        )
      } catch {
        setCurrentUser(null)
      }
    }

    checkUser()
    window.addEventListener('storage', checkUser)

    return () => {
      window.removeEventListener('storage', checkUser)
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('currentUser')
    localStorage.removeItem('pendingBooking')
    setCurrentUser(null)
    navigate('/', { replace: true })
  }

  return (
    <nav className="sticky top-0 z-[1100] border-b border-slate-200 bg-white/90 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-4 py-4 sm:px-6 lg:px-8">

        {/* Logo */}
        <Link to="/" className="text-2xl font-black tracking-tight text-blue-600">
          Parkir<span className="text-slate-900 dark:text-white">Temu.</span>
        </Link>

        {/* Menu */}
        <div className="hidden items-center gap-8 md:flex">
          <Link
            to="/"
            className="text-sm font-semibold text-slate-600 transition hover:text-blue-600 dark:text-slate-300"
          >
            Beranda
          </Link>

          <Link
            to="/search#fitur"
            className="text-sm font-semibold text-slate-600 transition hover:text-blue-600 dark:text-slate-300"
          >
            Fitur
          </Link>

          <Link
            to="/search"
            className="text-sm font-semibold text-slate-600 transition hover:text-blue-600 dark:text-slate-300"
          >
            Cari Parkir
          </Link>
        </div>

        {/* Bagian kanan */}
        <div className="flex items-center gap-3">

          {/* Theme */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-lg transition hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            title="Ganti tema"
          >
            {isDark ? '☀️' : '🌙'}
          </button>

          {currentUser ? (
            <>
              {/* Dashboard */}
              <Link
                to={
                  currentUser.role === 'operator'
                    ? '/owner-dashboard'
                    : '/user-dashboard'
                }
                className="hidden rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-700 transition hover:bg-blue-100 dark:bg-blue-950/40 dark:text-blue-300 sm:block"
              >
                Dashboard
              </Link>

              {/* Logout */}
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950/40"
              >
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden text-sm font-bold text-slate-700 transition hover:text-blue-600 dark:text-slate-200 sm:block"
              >
                Masuk
              </Link>

              <Link
                to="/register"
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                Daftar
              </Link>
            </>
          )}

        </div>
      </div>
    </nav>
  )
}
