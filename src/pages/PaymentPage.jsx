import { useState } from 'react'
import { Link } from 'react-router-dom'
import { saveBooking } from '../data/bookings'

const paymentMethods = [
  {
    id: 'cash',
    name: 'Tunai di lokasi',
    description: 'Pembayaran dicatat dan diselesaikan saat tiba.',
    icon: '💵',
  },
  {
    id: 'qris',
    name: 'QRIS',
    description: 'Konfirmasi pembayaran simulasi melalui QRIS.',
    icon: '▦',
  },
  {
    id: 'bank-transfer',
    name: 'Transfer bank',
    description: 'Konfirmasi pembayaran simulasi melalui transfer bank.',
    icon: '🏦',
  },
]

export default function PaymentPage() {
  const [booking, setBooking] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('pendingBooking'))
    } catch {
      return null
    }
  })
  const [selectedMethod, setSelectedMethod] = useState(
    booking?.paymentMethod || '',
  )
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')

  const handleConfirm = () => {
    if (!booking || !selectedMethod || booking.bookingStatus === 'confirmed') {
      return
    }

    const method = paymentMethods.find(({ id }) => id === selectedMethod)
    if (!method) {
      setError('Metode pembayaran tidak valid. Silakan pilih kembali.')
      return
    }

    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser'))
      if (!currentUser || currentUser.role !== 'user') {
        setError('Silakan masuk sebagai pengguna untuk melanjutkan pembayaran.')
        return
      }

      const updatedBooking = {
        ...booking,
        id: booking.id || crypto.randomUUID(),
        userId: currentUser.id,
        userName: currentUser.name,
        userEmail: currentUser.email,
        paymentMethod: selectedMethod,
        paymentStatus: selectedMethod === 'cash' ? 'pending' : 'paid',
        bookingStatus: 'confirmed',
        createdAt: booking.createdAt || new Date().toISOString(),
      }

      saveBooking(updatedBooking)
      setBooking(updatedBooking)
      setError('')
      setConfirmation(
        selectedMethod === 'cash'
          ? 'Pemesanan berhasil dicatat. Pembayaran tunai menunggu diselesaikan di lokasi.'
          : `Pembayaran ${method.name} berhasil dikonfirmasi (simulasi). Pemesanan sudah masuk ke dashboard.`,
      )
    } catch {
      setError('Pembayaran gagal dicatat. Periksa penyimpanan browser dan coba lagi.')
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 dark:bg-slate-950 dark:text-white sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Link
          to="/user-dashboard/search"
          className="text-sm font-semibold text-blue-600 hover:underline"
        >
          ← Kembali ke pencarian parkir
        </Link>

        <h1 className="mt-6 text-3xl font-black">Metode Pembayaran</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Pilih cara pembayaran untuk pemesanan parkirmu.
        </p>

        {!booking ? (
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="font-semibold">Data pemesanan tidak ditemukan.</p>
            <Link
              to="/user-dashboard/search"
              className="mt-4 inline-block font-bold text-blue-600 hover:underline"
            >
              Pilih lokasi parkir
            </Link>
          </section>
        ) : (
          <>
            <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-bold">Ringkasan pemesanan</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Lokasi</dt>
                  <dd className="text-right font-semibold">{booking.parkingName}</dd>
                </div>
                {booking.parkingAddress && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Alamat</dt>
                    <dd className="text-right">{booking.parkingAddress}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500 dark:text-slate-400">Kendaraan</dt>
                  <dd className="text-right">
                    {booking.vehicle === 'motor'
                      ? 'Sepeda Motor'
                      : booking.vehicle === 'mobil'
                        ? 'Mobil'
                        : 'Semua kendaraan'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <dt className="text-slate-500 dark:text-slate-400">Tarif</dt>
                  <dd className="text-right font-bold">{booking.price || 'Lihat tarif lokasi'}</dd>
                </div>
              </dl>
            </section>

            {booking.bookingStatus !== 'confirmed' && (
              <section className="mt-6 space-y-3" aria-label="Pilih metode pembayaran">
                {paymentMethods.map((method) => (
                  <label
                    key={method.id}
                    className={`flex cursor-pointer items-center gap-4 rounded-2xl border bg-white p-5 transition dark:bg-slate-900 ${
                      selectedMethod === method.id
                        ? 'border-blue-500 ring-2 ring-blue-500/20 dark:border-blue-500'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      checked={selectedMethod === method.id}
                      onChange={() => {
                        setSelectedMethod(method.id)
                        setError('')
                      }}
                      className="accent-blue-600"
                    />
                    <span className="text-2xl" aria-hidden="true">{method.icon}</span>
                    <span>
                      <span className="block font-bold">{method.name}</span>
                      <span className="mt-1 block text-sm text-slate-500 dark:text-slate-400">
                        {method.description}
                      </span>
                    </span>
                  </label>
                ))}
              </section>
            )}

            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Pembayaran QRIS dan transfer pada aplikasi ini masih simulasi dan
              tidak memproses atau menagih dana sungguhan.
            </p>

            {booking.bookingStatus !== 'confirmed' && (
              <button
                type="button"
                onClick={handleConfirm}
                disabled={!selectedMethod}
                className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Proses Pembayaran
              </button>
            )}

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
              >
                {error}
              </p>
            )}

            {confirmation && (
              <div
                role="status"
                className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <p>{confirmation}</p>
                <Link
                  to="/user-dashboard"
                  className="mt-2 inline-block font-bold underline"
                >
                  Lihat dashboard pengguna
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
