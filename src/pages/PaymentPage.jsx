import { useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest, getToken } from '../api/client'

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
      return JSON.parse(localStorage.getItem('pendingBooking')) || null
    } catch {
      return null
    }
  })
  const [selectedMethod, setSelectedMethod] = useState(
    booking?.paymentMethod || '',
  )
  const [confirmation, setConfirmation] = useState(() => {
    if (booking?.paymentStatus === 'paid') {
      return 'Pembayaran sudah lunas dan karcis booking ini sudah diterbitkan.'
    }
    if (booking?.bookingStatus === 'confirmed') {
      return 'Booking sudah diterima dan slot dicadangkan. Pembayaran tunai masih menunggu konfirmasi owner.'
    }
    return ''
  })
  const [error, setError] = useState('')

  const handleConfirm = async () => {
    if (!booking || !selectedMethod || booking.paymentStatus === 'paid') {
      return
    }

    const method = paymentMethods.find(({ id }) => id === selectedMethod)
    if (!method) {
      setError('Metode pembayaran tidak valid. Silakan pilih kembali.')
      return
    }

    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser'))
      if (!currentUser || currentUser.role !== 'user' || !getToken()) {
        setError('Silakan masuk sebagai pengguna untuk melanjutkan pembayaran.')
        return
      }

      const jenisId = booking.vehicle === 'mobil' ? 2 : 1

      // 1. Pastikan pengguna memiliki kendaraan sesuai jenis
      const kendaraanRes = await apiRequest('/kendaraan')
      let kendaraan = (kendaraanRes.data || []).find(
        (k) => Number(k.JENIS_KENDARAAN_ID) === jenisId,
      )
      if (!kendaraan) {
        const randNum = Math.floor(1000 + Math.random() * 9000)
        const createKendaraan = await apiRequest('/kendaraan', {
          method: 'POST',
          body: JSON.stringify({
            jenis_kendaraan_id: jenisId,
            plat_nomor: `BL ${randNum} PT`,
            merek: jenisId === 1 ? 'Motor Pribadi' : 'Mobil Pribadi',
          }),
        })
        kendaraan = { KENDARAAN_ID: createKendaraan.data.kendaraan_id }
      }

      // 2. Ambil slot TERSEDIA pada lokasi
      const slotsRes = await apiRequest(
        `/lokasi/${booking.parkingId}/slots?jenis_kendaraan_id=${jenisId}&status_slot=TERSEDIA`,
      )
      const availableSlot = (slotsRes.data || [])[0]
      if (!availableSlot) {
        setError('Slot baru saja penuh. Silakan pilih lokasi parkir lain.')
        return
      }

      // 3. Pastikan tarif_id tersedia
      let tarifId = booking.tarifId
      if (!tarifId) {
        const detailRes = await apiRequest(`/lokasi/${booking.parkingId}`)
        const matchTarif = (detailRes.data?.ketersediaan || []).find(
          (k) => Number(k.JENIS_KENDARAAN_ID) === jenisId,
        )
        tarifId = matchTarif?.TARIF_ID
      }

      if (!tarifId) {
        setError('Tarif untuk jenis kendaraan ini belum tersedia di lokasi tersebut.')
        return
      }

      // 4. Buat reservasi di Oracle lewat SP_BUAT_RESERVASI
      const now = new Date()
      const end = new Date(now.getTime() + 2 * 60 * 60 * 1000)
      const reservasiRes = await apiRequest('/reservasi', {
        method: 'POST',
        body: JSON.stringify({
          kendaraan_id: kendaraan.KENDARAAN_ID,
          slot_id: availableSlot.SLOT_ID,
          tarif_id: tarifId,
          waktu_mulai: now.toISOString(),
          waktu_selesai: end.toISOString(),
        }),
      })

      const reservasiId = reservasiRes.data.reservasi_id
      const kodeReservasi = reservasiRes.data.kode_reservasi
      const isPaid = selectedMethod !== 'cash'

      // 5. Jika non-tunai, langsung proses pembayaran atomik di Oracle
      if (isPaid) {
        const metodeRes = await apiRequest('/pembayaran/metode')
        const metodeList = metodeRes.data || []
        const targetTipe = selectedMethod === 'qris' ? 'QRIS' : 'VIRTUAL_ACCOUNT'
        const matchedMetode =
          metodeList.find((m) => m.TIPE_METODE === targetTipe) || metodeList[0]

        if (matchedMetode) {
          await apiRequest('/pembayaran', {
            method: 'POST',
            body: JSON.stringify({
              reservasi_id: reservasiId,
              metode_id: matchedMetode.METODE_ID,
              jenis_pembayaran: 'BIAYA_RESERVASI',
            }),
          })
        }
      }

      const updatedBooking = {
        ...booking,
        id: reservasiId,
        bookingCode: kodeReservasi,
        userId: currentUser.id,
        userName: currentUser.name,
        userEmail: currentUser.email,
        paymentMethod: selectedMethod,
        paymentStatus: isPaid ? 'paid' : 'pending',
        paymentCode: isPaid ? undefined : kodeReservasi,
        bookingStatus: 'confirmed',
        createdAt: booking.createdAt || new Date().toISOString(),
        ...(isPaid && {
          ticketCode: kodeReservasi,
          ticketIssuedAt: new Date().toISOString(),
        }),
      }

      localStorage.removeItem('pendingBooking')
      setBooking(updatedBooking)
      setError('')
      setConfirmation(
        isPaid
          ? `Pembayaran ${method.name} berhasil. Booking diterima dan karcis (${kodeReservasi}) otomatis diterbitkan.`
          : `Booking diterima dan slot dicadangkan. Kode bayar tunai: ${kodeReservasi}. Karcis terbit setelah pembayaran dikonfirmasi pengelola.`,
      )
    } catch (err) {
      setError(err.message || 'Pembayaran gagal dicatat. Silakan coba lagi.')
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 dark:bg-slate-950 dark:text-white sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Link
          to="/user-dashboard/bookings"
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
              to="/user-dashboard/bookings"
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
                {booking.paymentCode && (
                  <div className="flex justify-between gap-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <dt className="text-slate-500 dark:text-slate-400">Kode pembayaran</dt>
                    <dd className="font-black tracking-wider">{booking.paymentCode}</dd>
                  </div>
                )}
              </dl>
            </section>

            {booking.paymentStatus !== 'paid' && (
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

            {booking.paymentStatus !== 'paid' && (
              <button
                type="button"
                onClick={handleConfirm}
                disabled={!selectedMethod}
                className="mt-6 w-full rounded-xl bg-blue-600 px-5 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {booking.bookingStatus === 'confirmed'
                  ? 'Lunasi & Terbitkan Karcis'
                  : 'Proses Pembayaran'}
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
                {booking.ticketCode && (
                  <p className="mt-2 font-black tracking-widest">
                    Karcis: {booking.ticketCode}
                  </p>
                )}
                <Link
                  to="/user-dashboard/profile"
                  className="mt-2 inline-block font-bold underline"
                >
                  Lihat profil, riwayat, dan karcis
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
