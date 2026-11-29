
import { Link } from 'react-router-dom'

export default function Navbar({ isDark, toggleTheme }) {
  return (
    <nav className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">

        <Link to="/" className="text-2xl font-bold text-blue-700">
          Parkir<span className="text-gray-900 dark:text-white">Temu.</span>
        </Link>

        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600 dark:text-gray-300">
          <Link to="/">Beranda</Link>
          <a href="#fitur">Fitur</a>
          <Link to="search">Cari Parkir</Link>
        </div>

        <div className="flex items-center gap-4">

          <button
            onClick={toggleTheme}
            aria-label={isDark ? 'Aktifkan light mode' : 'Aktifkan dark mode'}
            className="w-10 h-10 rounded-full bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition text-xl"
          >
            {isDark ? '☀️' : '🌙'}
          </button>

          <Link
            to="/login"
            className="text-sm font-semibold text-gray-700 dark:text-gray-200"
          >
            Masuk
          </Link>

          <Link
            to="/register"
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
          >
            Daftar
          </Link>

        </div>
      </div>
    </nav>
  )
}
