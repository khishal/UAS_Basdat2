import { NavLink } from 'react-router-dom'

const userDashboardPages = [
  { label: 'Beranda', path: '/user-dashboard', end: true },
  { label: 'Booking', path: '/user-dashboard/bookings' },
  { label: 'Profil', path: '/user-dashboard/profile' },
]

export default function UserDashboardNav({ vertical = false }) {
  return (
    <nav
      aria-label="Navigasi dashboard pengguna"
      className={`rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900 ${
        vertical ? 'grid gap-2' : 'flex flex-wrap gap-2'
      }`}
    >
      {userDashboardPages.map((page) => (
        <NavLink
          key={page.path}
          to={page.path}
          end={page.end}
          className={({ isActive }) =>
            `rounded-xl px-4 py-2 text-sm font-semibold transition ${
              isActive
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`
          }
        >
          {page.label}
        </NavLink>
      ))}
    </nav>
  )
}
