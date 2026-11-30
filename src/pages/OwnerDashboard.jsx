import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BOOKINGS_CHANGED_EVENT,
  BOOKINGS_STORAGE_KEY,
  getBookings,
} from '../data/bookings'

export default function OwnerDashboard() {
  const navigate = useNavigate()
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

  const handleLogout = () => {
    localStorage.removeItem('currentUser')
    window.dispatchEvent(new Event('parkirTemuAuthChanged'))
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">

      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-5">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold text-blue-600">
            Parkir<span className="text-slate-900 dark:text-white">Temu.</span>
          </h1>

          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl bg-red-500 text-white"
          >
            Keluar
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">

        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
            Dashboard Pemilik Parkir
          </h2>
          <p className="mt-2 text-slate-500 dark:text-slate-400">
            Kelola lokasi, tarif, slot, dan pemesanan parkirmu.
          </p>
        </div>

        {/* Statistik */}
        <div className="grid gap-5 md:grid-cols-3">

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800">
            <p className="text-slate-500">Total Lokasi</p>
            <h3 className="text-3xl font-bold mt-3 dark:text-white">0</h3>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800">
            <p className="text-slate-500">Total Slot Parkir</p>
            <h3 className="text-3xl font-bold mt-3 text-blue-600">0</h3>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800">
            <p className="text-slate-500">Booking Masuk</p>
            <h3 className="text-3xl font-bold mt-3 text-green-600">{bookings.length}</h3>
          </div>

        </div>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5">
            <h3 className="text-xl font-bold dark:text-white">Pemesanan dan Pembayaran</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Transaksi yang telah dikonfirmasi pengguna.
            </p>
          </div>

          {bookingError ? (
            <p role="alert" className="text-sm text-red-600">{bookingError}</p>
          ) : bookings.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Belum ada pemesanan yang masuk.
            </p>
          ) : (
            <div className="space-y-3">
              {bookings.map((booking) => (
                <article
                  key={booking.id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                >
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <h4 className="font-bold">{booking.parkingName}</h4>
                      <p className="mt-1 text-sm text-slate-500">
                        {booking.userName || 'Pengguna'} · {booking.userEmail || '-'}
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
                  <p className="mt-2 text-xs text-slate-500">
                    Metode: {booking.paymentMethod} ·{' '}
                    {booking.createdAt
                      ? new Date(booking.createdAt).toLocaleString('id-ID')
                      : 'Waktu tidak tersedia'}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Menu Pengelolaan */}
        <div className="mt-8 grid gap-5 md:grid-cols-2">

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800">
            <h3 className="text-xl font-bold dark:text-white">
              Kelola Lokasi Parkir
            </h3>
            <p className="text-slate-500 mt-2">
              Tambahkan dan atur informasi lokasi parkir.
            </p>
            <button className="mt-5 bg-blue-600 text-white px-5 py-3 rounded-xl">
              Kelola Lokasi
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border dark:border-slate-800">
            <h3 className="text-xl font-bold dark:text-white">
              Kelola Pemesanan
            </h3>
            <p className="text-slate-500 mt-2">
              Lihat dan kelola pemesanan parkir dari pengguna.
            </p>
            <button className="mt-5 bg-blue-600 text-white px-5 py-3 rounded-xl">
              Lihat Pemesanan
            </button>
          </div>

        </div>

        <Link
          to="/search"
          className="inline-block mt-8 text-blue-600 hover:underline"
        >
          ← Lihat halaman pencarian parkir
        </Link>

      </main>
    </div>
  )
}