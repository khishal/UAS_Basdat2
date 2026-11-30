
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import UserDashboardNav from '../components/UserDashboardNav'
import {
  BOOKINGS_CHANGED_EVENT,
  BOOKINGS_STORAGE_KEY,
  getBookings,
  printBookingTicket,
} from '../data/bookings'

export default function UserDashboard() {
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('currentUser'))
    } catch {
      return null
    }
  })
  const [bookings, setBookings] = useState([])
  const [bookingError, setBookingError] = useState('')
  const [ticketError, setTicketError] = useState('')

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
    (booking) =>
      booking.bookingStatus === 'confirmed' ||
      booking.bookingStatus === 'checked-in',
  ).length
  const completedBookings = userBookings.filter(
    (booking) => booking.bookingStatus === 'completed',
  ).length

  const handlePrintTicket = (booking) => {
    try {
      printBookingTicket(`parking-ticket-${booking.id}`)
      setTicketError('')
    } catch {
      setTicketError('Karcis tidak dapat dicetak. Muat ulang halaman dan coba lagi.')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-white">
        <main className="mx-auto w-full">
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
            <UserDashboardNav />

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
                  to="/user-dashboard/bookings"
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
                  to="/user-dashboard/bookings"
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
                    to="/user-dashboard/bookings"
                    className="mt-4 inline-block text-sm font-bold text-blue-600 hover:underline"
                  >
                    Mulai cari parkir →
                  </Link>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  {ticketError && (
                    <p role="alert" className="text-sm text-red-600">
                      {ticketError}
                    </p>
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
                        </div>
                        <div className="text-sm sm:text-right">
                          <p className="font-bold">{booking.price || 'Tarif tidak tersedia'}</p>
                          <p className={booking.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'}>
                            {booking.paymentStatus === 'paid'
                              ? 'Pembayaran berhasil (simulasi)'
                              : 'Menunggu pembayaran tunai'}
                          </p>
                          <p className={booking.ownerPaymentStatus === 'confirmed' ? 'text-emerald-600' : 'text-amber-600'}>
                            {booking.ownerPaymentStatus === 'confirmed'
                              ? 'Pembayaran dikonfirmasi owner'
                              : 'Menunggu konfirmasi owner'}
                          </p>
                        </div>
                      </div>
                      {booking.ticketCode && (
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
                              : 'Tunjukkan kode ini kepada petugas parkir.'}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Diterbitkan: {new Date(booking.ticketIssuedAt).toLocaleString('id-ID')}
                          </p>
                          {booking.ticketStatus === 'used' ||
                          booking.bookingStatus === 'completed' ? (
                            <p className="mt-2 text-xs font-semibold text-slate-500">
                              Tidak berlaku untuk parkir berikutnya.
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
                    </article>
                  ))}
                </div>
              )}
            </section>

            <footer className="border-t border-slate-200 pt-5 text-center text-xs text-slate-400 dark:border-slate-800">
              © 2026 ParkirTemu. Smart Parking Solution.
            </footer>
          </div>
        </main>
    </div>
  )
}
