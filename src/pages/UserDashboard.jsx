
import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BOOKINGS_CHANGED_EVENT,
  BOOKINGS_STORAGE_KEY,
  getBookings,
} from '../data/bookings'

export default function UserDashboard() {
  const navigate = useNavigate()
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('currentUser'))
    } catch {
      return null
    }
  })
  const [bookings, setBookings] = useState([])
  const [bookingError, setBookingError] = useState('')

  useEffect(() => {
    const refreshBookings = () => {
      try {
        setBookings(getBookings())
        setBookingError('')
      } catch {
        setBookingError('Data pemesanan tidak dapat dibaca dari penyimpanan browser.')
      }
    }

    const handleStorage = (event) => {
      if (event.key === BOOKINGS_STORAGE_KEY || event.key === null) {
        refreshBookings()
      }
    }

    refreshBookings()
    window.addEventListener(BOOKINGS_CHANGED_EVENT, refreshBookings)
    window.addEventListener('storage', handleStorage)

    return () => {
      window.removeEventListener(BOOKINGS_CHANGED_EVENT, refreshBookings)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  const userBookings = bookings.filter((booking) => booking.userId === user?.id)
  const activeBookings = userBookings.filter(
    (booking) => booking.bookingStatus === 'confirmed',
  ).length
  const completedBookings = userBookings.filter(
    (booking) => booking.bookingStatus === 'completed',
  ).length

  const handleLogout = () => {
    localStorage.removeItem('currentUser')
    localStorage.removeItem('pendingBooking')

    window.dispatchEvent(new Event('parkirTemuAuthChanged'))
    navigate('/', { replace: true })
  }

  const menuItems = [
    { icon: '⌂', label: 'Dashboard', path: '/user-dashboard' },
    { icon: '⌖', label: 'Cari Parkir', path: '/user-dashboard/search' },
  ]

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-white">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 md:flex md:flex-col">
          <Link to="/user-dashboard" className="mb-10 text-2xl font-black tracking-tight text-blue-600">
            ParkirTemu<span className="text-slate-900 dark:text-white">.</span>
          </Link>

          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Menu Utama
          </p>

          <nav className="space-y-2">
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 font-medium transition ${
                  item.path === '/user-dashboard'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800'
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-auto">
            <div className="mb-4 rounded-2xl bg-blue-50 p-4 dark:bg-slate-800">
              <p className="text-sm font-bold text-blue-700 dark:text-blue-300">
                Butuh tempat parkir?
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Temukan lokasi parkir terdekat dengan mudah.
              </p>
              <Link
                to="/user-dashboard/search"
                className="mt-3 block rounded-lg bg-blue-600 px-3 py-2 text-center text-sm font-semibold text-white hover:bg-blue-700"
              >
                Cari Sekarang
              </Link>
            </div>

            <button
              onClick={handleLogout}
              className="w-full rounded-xl px-4 py-3 text-left font-medium text-red-500 transition hover:bg-red-50 dark:hover:bg-red-950"
            >
              ↪ Keluar
            </button>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1">
          {/* HEADER */}
          <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900 md:px-8">
            <div>
              <h1 className="text-lg font-bold md:text-xl">
                Dashboard Pengguna
              </h1>
              <p className="text-xs text-slate-500 md:text-sm">
                Selamat datang kembali di ParkirTemu
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-bold">
                  {user?.name || 'Pengguna'}
                </p>
                <p className="text-xs text-slate-500">Pengguna</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700 dark:bg-blue-900 dark:text-blue-200">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-8 p-5 md:p-8">

            {/* GREETING */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 to-indigo-600 p-7 text-white md:p-10">
              <div className="relative z-10 max-w-xl">
                <p className="mb-2 text-sm font-medium text-blue-100">
                  PARKIRTEMU • SMART PARKING
                </p>
                <h2 className="text-2xl font-black leading-tight md:text-4xl">
                  Halo, {user?.name?.split(' ')[0] || 'Pengguna'}!
                  <br />
                  Mau parkir di mana hari ini?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-blue-100 md:text-base">
                  Temukan tempat parkir, lihat lokasi melalui peta,
                  dan rencanakan perjalananmu dengan lebih mudah.
                </p>
                <Link
                  to="/user-dashboard/search"
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-blue-700 shadow-lg transition hover:bg-blue-50"
                >
                  ⌖ Cari Tempat Parkir
                  <span>→</span>
                </Link>
              </div>

              <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full border-[35px] border-white/10" />
              <div className="pointer-events-none absolute -bottom-28 right-28 h-64 w-64 rounded-full bg-white/10" />
            </section>

            {/* STATISTICS */}
            <section>
              <div className="mb-4">
                <h2 className="text-lg font-bold">Ringkasan Aktivitas</h2>
                <p className="text-sm text-slate-500">
                  Informasi aktivitas parkirmu
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    title: 'Total Booking',
                    value: userBookings.length,
                    icon: '▣',
                    color: 'blue',
                    description: 'Seluruh pemesanan',
                  },
                  {
                    title: 'Booking Aktif',
                    value: activeBookings,
                    icon: '◷',
                    color: 'amber',
                    description: 'Pemesanan berlangsung',
                  },
                  {
                    title: 'Booking Selesai',
                    value: completedBookings,
                    icon: '✓',
                    color: 'emerald',
                    description: 'Parkir telah selesai',
                  },
                ].map((stat) => (
                  <div
                    key={stat.title}
                    className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-slate-500">
                        {stat.title}
                      </p>
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-xl dark:bg-slate-800">
                        {stat.icon}
                      </span>
                    </div>
                    <p className="mt-4 text-3xl font-black">{stat.value}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {stat.description}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* QUICK ACTIONS */}
            <section>
              <h2 className="mb-4 text-lg font-bold">Akses Cepat</h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <Link
                  to="/user-dashboard/search"
                  className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-2xl text-blue-700 dark:bg-blue-900 dark:text-blue-200">
                    ⌖
                  </div>
                  <h3 className="font-bold">Cari Tempat Parkir</h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Lihat peta dan temukan lokasi parkir yang tersedia.
                  </p>
                  <p className="mt-4 text-sm font-bold text-blue-600 group-hover:translate-x-1 transition">
                    Buka Peta →
                  </p>
                </Link>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-2xl text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200">
                    ▤
                  </div>
                  <h3 className="font-bold">Riwayat Pemesanan</h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Lihat daftar pemesanan dan tiket parkirmu.
                  </p>
                  <p className="mt-4 text-xs font-medium text-slate-400">
                    {userBookings.length} pemesanan tercatat
                  </p>
                </div>
              </div>
            </section>

            {/* RECENT BOOKING */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold">Pemesanan Terbaru</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Aktivitas pemesanan parkirmu
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500 dark:bg-slate-800">
                  {userBookings.length} Pemesanan
                </span>
              </div>

              {bookingError ? (
                <p role="alert" className="mt-5 text-sm text-red-600">
                  {bookingError}
                </p>
              ) : userBookings.length === 0 ? (
                <div className="py-12 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-2xl dark:bg-slate-800">
                    ▤
                  </div>
                  <h3 className="font-semibold">Belum ada pemesanan</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Pemesanan parkirmu akan muncul di sini.
                  </p>
                  <Link
                    to="/user-dashboard/search"
                    className="mt-4 inline-block text-sm font-bold text-blue-600 hover:underline"
                  >
                    Mulai cari parkir →
                  </Link>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {userBookings.map((booking) => (
                    <article
                      key={booking.id}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                    >
                      <div className="flex flex-wrap justify-between gap-3">
                        <div>
                          <h3 className="font-bold">{booking.parkingName}</h3>
                          <p className="mt-1 text-sm text-slate-500">
                            {booking.parkingAddress}
                          </p>
                        </div>
                        <div className="text-sm sm:text-right">
                          <p className="font-bold">{booking.price || 'Tarif tidak tersedia'}</p>
                          <p className={booking.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'}>
                            {booking.paymentStatus === 'paid'
                              ? 'Pembayaran berhasil (simulasi)'
                              : 'Menunggu pembayaran tunai'}
                          </p>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* MOBILE LOGOUT */}
            <button
              onClick={handleLogout}
              className="w-full rounded-xl border border-red-200 py-3 font-semibold text-red-500 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-950 md:hidden"
            >
              Keluar dari Akun
            </button>

            <footer className="border-t border-slate-200 pt-5 text-center text-xs text-slate-400 dark:border-slate-800">
              © 2026 ParkirTemu. Smart Parking Solution.
            </footer>
          </div>
        </main>
      </div>
    </div>
  )
}
