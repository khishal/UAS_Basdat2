import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import UserDashboardNav from '../components/UserDashboardNav'
import ProfileSettings from '../components/ProfileSettings'
import {
  BOOKINGS_CHANGED_EVENT,
  BOOKINGS_STORAGE_KEY,
  getBookings,
  printBookingTicket,
} from '../data/bookings'

export default function UserProfilePage({ isDark, toggleTheme }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('currentUser'))
    } catch {
      return null
    }
  })
  const [bookings, setBookings] = useState([])
  const [error, setError] = useState('')
  const [ticketError, setTicketError] = useState('')

  useEffect(() => {
    const refreshUser = () => {
      try {
        setUser(JSON.parse(localStorage.getItem('currentUser')))
      } catch {
        setUser(null)
      }
    }

    window.addEventListener('parkirTemuAuthChanged', refreshUser)
    return () => {
      window.removeEventListener('parkirTemuAuthChanged', refreshUser)
    }
  }, [])

  useEffect(() => {
    const refreshBookings = () => {
      try {
        setBookings(getBookings())
        setError('')
      } catch {
        setError('Riwayat pembayaran tidak dapat dibaca dari penyimpanan browser.')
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
  const paidBookings = userBookings.filter(
    (booking) => booking.paymentStatus === 'paid',
  )

  const handlePrintTicket = (booking) => {
    try {
      printBookingTicket(`parking-ticket-${booking.id}`)
      setTicketError('')
    } catch {
      setTicketError('Karcis tidak dapat dicetak. Muat ulang halaman dan coba lagi.')
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('currentUser')
    localStorage.removeItem('pendingBooking')
    window.dispatchEvent(new Event('parkirTemuAuthChanged'))
    navigate('/', { replace: true })
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 dark:bg-slate-950 dark:text-white sm:px-6">
      <header className="-mx-4 -mt-8 mb-8 border-b border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-slate-900 sm:-mx-6 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <Link to="/user-dashboard" className="text-2xl font-black text-blue-600">
            ParkirTemu<span className="text-slate-900 dark:text-white">.</span>
          </Link>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-6">
          <div className="mb-5 flex items-center gap-3 px-2 py-2">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100 text-lg font-black text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {(user?.name || 'P').slice(0, 1).toUpperCase()}
            </div>
            <div>
              <p className="truncate font-bold">{user?.name || 'Pengguna'}</p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user?.email || ''}
              </p>
            </div>
          </div>
          <UserDashboardNav vertical />
        </aside>

        <div className="min-w-0">
          <header className="mb-6">
            <h1 className="text-3xl font-black">Settings</h1>
            <p className="mt-2 text-slate-500 dark:text-slate-400">
              Kelola profil akun, keamanan, dan riwayat pembayaran.
            </p>
          </header>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <ProfileSettings
              accountType="user"
              isDark={isDark}
              toggleTheme={toggleTheme}
              onLogout={handleLogout}
            />
          </section>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Riwayat Pembayaran</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Status pembayaran dan karcis untuk semua booking-mu.
                </p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                {paidBookings.length} pembayaran lunas
              </span>
            </div>

            {error ? (
              <p role="alert" className="mt-5 text-sm text-red-600">{error}</p>
            ) : userBookings.length === 0 ? (
              <div className="py-12 text-center">
                <p className="font-semibold">Belum ada riwayat pembayaran.</p>
                <Link
                  to="/user-dashboard/bookings"
                  className="mt-3 inline-block font-bold text-blue-600 hover:underline"
                >
                  Cari tempat parkir →
                </Link>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {ticketError && (
                  <p role="alert" className="text-sm text-red-600">{ticketError}</p>
                )}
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
                        <p className="mt-1 text-xs text-slate-500">
                          {booking.createdAt
                            ? new Date(booking.createdAt).toLocaleString('id-ID')
                            : 'Waktu booking tidak tersedia'}
                          {' · '}
                          {booking.paymentMethod || 'Metode tidak tersedia'}
                        </p>
                      </div>
                      <div className="text-sm sm:text-right">
                        <p className="font-bold">{booking.price || 'Tarif tidak tersedia'}</p>
                        <p className={booking.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'}>
                          {booking.paymentStatus === 'paid'
                            ? 'Lunas'
                            : 'Menunggu pembayaran tunai'}
                        </p>
                      </div>
                    </div>

                    {booking.paymentStatus === 'pending' && booking.paymentCode && (
                      <div className="mt-4 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                          Kode Pembayaran Tunai
                        </p>
                        <p className="mt-1 text-xl font-black tracking-widest">
                          {booking.paymentCode}
                        </p>
                        <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
                          Tunjukkan kode ini kepada owner saat membayar.
                        </p>
                      </div>
                    )}

                    {booking.paymentStatus === 'paid' && booking.ticketCode && (
                      <div
                        id={`parking-ticket-${booking.id}`}
                        className="mt-4 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50 p-4 dark:border-blue-800 dark:bg-blue-950/30"
                      >
                        <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                          Karcis Parkir
                        </p>
                        <p className="mt-2 text-2xl font-black tracking-widest">
                          {booking.ticketCode}
                        </p>
                        <p className="mt-1 text-sm">
                          {booking.ticketStatus === 'used' ||
                          booking.bookingStatus === 'completed'
                            ? 'Karcis selesai dan sudah digunakan.'
                            : 'Tunjukkan kode ini kepada petugas saat tiba.'}
                        </p>
                        {booking.ticketStatus === 'used' ||
                        booking.bookingStatus === 'completed' ? (
                          <p className="mt-2 text-xs font-semibold text-slate-500">
                            Karcis tidak berlaku lagi.
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handlePrintTicket(booking)}
                            className="mt-3 rounded-lg border border-blue-600 px-3 py-2 text-sm font-bold text-blue-700 dark:text-blue-300"
                          >
                            Cetak Karcis
                          </button>
                        )}
                      </div>
                    )}
                    {booking.paymentStatus === 'paid' && !booking.ticketCode && (
                      <p className="mt-3 text-sm text-amber-600">
                        Karcis belum diterbitkan oleh pemilik parkir.
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
