import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  CircleMarker,
  MapContainer,
  TileLayer,
  useMapEvents,
} from 'react-leaflet'
import { printBookingTicket } from '../data/bookings'
import { apiRequest, getToken, mapBookingFromApi, setToken } from '../api/client'
import { reverseGeocode } from '../data/reverseGeocoding'
import ProfileSettings from '../components/ProfileSettings'

function getAvailableSlots(loc) {
  if (loc.availableSlots !== undefined && loc.availableSlots !== null) {
    return Number(loc.availableSlots)
  }
  return Number(loc.capacity || 0)
}

const createEmptyParkingForm = () => ({
  name: '',
  address: '',
  area: '',
  capacity: '',
  priceMotor: '2000',
  priceCar: '5000',
  latitude: '',
  longitude: '',
  motorcycle: true,
  car: true,
})

function ParkingLocationPicker({ position, onSelect }) {
  useMapEvents({
    click(event) {
      onSelect({
        latitude: event.latlng.lat.toFixed(6),
        longitude: event.latlng.lng.toFixed(6),
      })
    },
  })

  if (!position) return null

  return (
    <CircleMarker
      center={position}
      radius={9}
      pathOptions={{ color: '#1d4ed8', fillColor: '#3b82f6', fillOpacity: 0.9 }}
    />
  )
}

export default function OwnerDashboard({
  page = 'overview',
  isDark,
  toggleTheme,
}) {
  const navigate = useNavigate()
  const [ownerId] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('currentUser'))?.id || null
    } catch {
      return null
    }
  })
  const [bookings, setBookings] = useState([])
  const [bookingError, setBookingError] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionNotice, setActionNotice] = useState('')
  const [locations, setLocations] = useState([])
  const [locationError, setLocationError] = useState('')
  const [parkingForm, setParkingForm] = useState(createEmptyParkingForm)
  const [ticketCodeInput, setTicketCodeInput] = useState('')
  const [addressLookup, setAddressLookup] = useState({
    status: 'idle',
    message: '',
  })
  const refreshBookings = useCallback(async () => {
    if (!getToken()) return
    try {
      const res = await apiRequest('/pengelola/reservasi')
      setBookings((res.data || []).map(mapBookingFromApi))
      setBookingError('')
    } catch (err) {
      setBookingError(err.message || 'Data pemesanan tidak dapat dimuat.')
    }
  }, [])

  const refreshLocations = useCallback(async () => {
    if (!getToken()) return
    try {
      const res = await apiRequest('/pengelola/lokasi')
      const mapped = (res.data || []).map((row) => ({
        id: row.LOKASI_ID,
        ownerId,
        name: row.NAMA_LOKASI,
        address: row.ALAMAT,
        area: row.KOTA,
        position: [Number(row.LATITUDE), Number(row.LONGITUDE)],
        capacity: Number(row.TOTAL_SLOT || 0),
        availableSlots: Number(row.SLOT_TERSEDIA || 0),
      }))
      setLocations(mapped)
      setLocationError('')
    } catch (err) {
      setLocationError(err.message || 'Data lokasi tidak dapat dimuat.')
    }
  }, [ownerId])

  useEffect(() => {
    refreshBookings()
    const interval = window.setInterval(refreshBookings, 15000)
    const onFocus = () => refreshBookings()
    window.addEventListener('focus', onFocus)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', onFocus)
    }
  }, [refreshBookings])

  useEffect(() => {
    refreshLocations()
  }, [refreshLocations])

  useEffect(() => {
    if (!parkingForm.latitude || !parkingForm.longitude) return undefined

    const controller = new AbortController()
    const timeout = window.setTimeout(async () => {
      try {
        const location = await reverseGeocode(
          Number(parkingForm.latitude),
          Number(parkingForm.longitude),
          controller.signal,
        )
        if (controller.signal.aborted) return

        setParkingForm((previous) => ({
          ...previous,
          address: location.address,
          area: location.area,
        }))
        setAddressLookup({
          status: 'success',
          message: 'Alamat lengkap dan wilayah terisi otomatis.',
        })
      } catch {
        if (controller.signal.aborted) return
        setAddressLookup({
          status: 'error',
          message: 'Alamat otomatis tidak tersedia. Silakan isi alamat dan wilayah secara manual.',
        })
      }
    }, 600)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [parkingForm.latitude, parkingForm.longitude])

  const handleLogout = () => {
    setToken('')
    localStorage.removeItem('currentUser')
    window.dispatchEvent(new Event('parkirTemuAuthChanged'))
    navigate('/', { replace: true })
  }

  const handleParkingFormChange = (event) => {
    const { name, value, type, checked } = event.target
    setParkingForm((previous) => ({
      ...previous,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleAddParkingLocation = async (event) => {
    event.preventDefault()
    setLocationError('')

    const capacity = Number(parkingForm.capacity)
    const latitude = Number(parkingForm.latitude)
    const longitude = Number(parkingForm.longitude)
    const priceMotor = Number(parkingForm.priceMotor)
    const priceCar = Number(parkingForm.priceCar)

    if (
      !parkingForm.name.trim() ||
      !parkingForm.address.trim() ||
      !parkingForm.area.trim()
    ) {
      setLocationError('Nama lokasi, alamat, dan wilayah wajib diisi.')
      return
    }
    if (!parkingForm.motorcycle && !parkingForm.car) {
      setLocationError('Pilih setidaknya satu jenis kendaraan.')
      return
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      setLocationError('Kapasitas harus berupa bilangan bulat minimal 1.')
      return
    }
    if (
      !parkingForm.latitude ||
      !parkingForm.longitude ||
      !Number.isFinite(latitude) ||
      latitude < -90 ||
      latitude > 90 ||
      !Number.isFinite(longitude) ||
      longitude < -180 ||
      longitude > 180
    ) {
      setLocationError('Koordinat latitude atau longitude tidak valid.')
      return
    }
    if (
      (parkingForm.motorcycle &&
        (!parkingForm.priceMotor || !Number.isFinite(priceMotor) || priceMotor < 0)) ||
      (parkingForm.car &&
        (!parkingForm.priceCar || !Number.isFinite(priceCar) || priceCar < 0))
    ) {
      setLocationError('Tarif kendaraan harus berupa angka nol atau lebih.')
      return
    }

    try {
      const katRes = await apiRequest('/lokasi/kategori')
      const kategoriId = katRes.data?.[0]?.KATEGORI_ID || 1

      const createdLok = await apiRequest('/pengelola/lokasi', {
        method: 'POST',
        body: JSON.stringify({
          kategori_id: kategoriId,
          nama_lokasi: parkingForm.name.trim(),
          alamat: parkingForm.address.trim(),
          kota: parkingForm.area.trim(),
          latitude,
          longitude,
        }),
      })

      const lokasiId = createdLok.data.lokasi_id

      if (parkingForm.motorcycle) {
        await apiRequest(`/pengelola/lokasi/${lokasiId}/tarif`, {
          method: 'POST',
          body: JSON.stringify({
            jenis_kendaraan_id: 1,
            tarif_per_jam: priceMotor,
          }),
        })
      }

      if (parkingForm.car) {
        await apiRequest(`/pengelola/lokasi/${lokasiId}/tarif`, {
          method: 'POST',
          body: JSON.stringify({
            jenis_kendaraan_id: 2,
            tarif_per_jam: priceCar,
          }),
        })
      }

      const slotRequests = []
      for (let i = 1; i <= capacity; i += 1) {
        const jenisId =
          parkingForm.motorcycle && parkingForm.car
            ? i % 2 === 1
              ? 1
              : 2
            : parkingForm.motorcycle
              ? 1
              : 2
        const prefix = jenisId === 1 ? 'M' : 'C'
        slotRequests.push(
          apiRequest(`/pengelola/lokasi/${lokasiId}/slot`, {
            method: 'POST',
            body: JSON.stringify({
              jenis_kendaraan_id: jenisId,
              kode_slot: `${prefix}-${String(i).padStart(2, '0')}`,
              area_lantai: 'Lantai 1',
            }),
          }),
        )
      }
      await Promise.all(slotRequests)

      setParkingForm(createEmptyParkingForm())
      setAddressLookup({ status: 'idle', message: '' })
      setLocationError('')
      await refreshLocations()
    } catch (err) {
      setLocationError(err.message || 'Lokasi gagal disimpan.')
    }
  }

  const handleConfirmPayment = async (booking) => {
    if (booking.bookingStatus === 'cancelled') return false

    try {
      const metodeRes = await apiRequest('/pembayaran/metode')
      const tunai =
        (metodeRes.data || []).find((m) => m.TIPE_METODE === 'TUNAI') ||
        metodeRes.data?.[0]

      await apiRequest('/pembayaran', {
        method: 'POST',
        body: JSON.stringify({
          reservasi_id: booking.id,
          metode_id: tunai?.METODE_ID || 1,
          jenis_pembayaran: 'BIAYA_RESERVASI',
        }),
      })

      await refreshBookings()
      setActionError('')
      setActionNotice('Pembayaran dikonfirmasi dan karcis berhasil diterbitkan.')
      return true
    } catch (err) {
      setActionError(err.message || 'Konfirmasi pembayaran gagal disimpan.')
      setActionNotice('')
      return false
    }
  }

  const handleCheckIn = async (event) => {
    event.preventDefault()
    const enteredTicketCode = ticketCodeInput.trim().toUpperCase()
    setActionNotice('')

    let currentBookings = bookings
    try {
      const latestRes = await apiRequest('/pengelola/reservasi')
      currentBookings = (latestRes.data || []).map(mapBookingFromApi)
      setBookings(currentBookings)
    } catch {
      // Fallback ke state yang ada jika fetch gagal
    }

    const booking = currentBookings.find(
      (item) =>
        item.ticketCode?.toUpperCase() === enteredTicketCode ||
        item.bookingCode?.toUpperCase() === enteredTicketCode,
    )

    if (!booking) {
      setActionError('Kode reservasi / karcis tidak ditemukan.')
      return
    }

    if (booking.paymentStatus !== 'paid') {
      if (booking.bookingStatus === 'cancelled' || booking.bookingStatus === 'completed') {
        setActionError('Booking ini sudah ditutup dan tidak dapat dibayar.')
        return
      }
      if (await handleConfirmPayment(booking)) {
        setTicketCodeInput('')
      }
      return
    }

    if (booking.bookingStatus === 'completed') {
      setActionError('Booking ini sudah selesai.')
      return
    }
    if (booking.bookingStatus === 'checked-in') {
      setActionError('Karcis ini sudah digunakan untuk check-in.')
      return
    }

    try {
      await apiRequest(`/reservasi/${booking.id}/checkin`, { method: 'POST' })
      await refreshBookings()
      setTicketCodeInput('')
      setActionError('')
      setActionNotice('Check-in berhasil dicatat.')
    } catch (err) {
      setActionError(err.message || 'Check-in gagal disimpan.')
    }
  }

  const handleCompleteParking = async (booking) => {
    if (
      booking.bookingStatus === 'completed' ||
      booking.bookingStatus === 'cancelled'
    ) return

    try {
      await apiRequest(`/reservasi/${booking.id}/checkout`, { method: 'POST' })
      await refreshBookings()
      await refreshLocations()
      setActionError('')
      navigate('/owner-dashboard/history')
    } catch (err) {
      setActionError(err.message || 'Penyelesaian parkir gagal disimpan.')
    }
  }

  const handleCancelBooking = async (booking) => {
    if (booking.paymentStatus === 'paid') return

    try {
      await apiRequest(`/reservasi/${booking.id}/batal`, { method: 'PATCH' })
      await refreshBookings()
      await refreshLocations()
      setActionError('')
    } catch (err) {
      setActionError(err.message || 'Pembatalan booking gagal disimpan.')
    }
  }

  const handlePrintTicket = (booking) => {
    try {
      printBookingTicket(`parking-ticket-${booking.id}`)
      setActionError('')
    } catch {
      setActionError('Karcis tidak dapat dicetak. Muat ulang halaman dan coba lagi.')
    }
  }

  const totalSlots = locations.reduce(
    (total, location) => total + (Number(location.capacity) || 0),
    0,
  )
  const ownerBookings = bookings.filter(
    (booking) => booking.paymentCode || booking.ticketCode,
  )
  const historyBookings = ownerBookings.filter(
    (booking) =>
      booking.bookingStatus === 'completed' ||
      booking.bookingStatus === 'cancelled',
  )
  const activeOwnerBookings = ownerBookings.filter(
    (booking) =>
      booking.bookingStatus !== 'completed' &&
      booking.bookingStatus !== 'cancelled',
  )
  const selectedPosition =
    parkingForm.latitude && parkingForm.longitude
      ? [Number(parkingForm.latitude), Number(parkingForm.longitude)]
      : null
  const pageDetails = {
    overview: {
      title: 'Ringkasan',
      description: 'Pantau lokasi, kapasitas, dan pesanan parkirmu.',
    },
    locations: {
      title: 'Kelola Lokasi',
      description: 'Tambah dan pantau lokasi parkir yang kamu kelola.',
    },
    bookings: {
      title: 'Pembayaran & Karcis',
      description: 'Konfirmasi pembayaran dan terbitkan karcis pesanan.',
    },
    history: {
      title: 'Riwayat Parkir',
      description: 'Daftar booking yang sudah selesai atau dibatalkan.',
    },
    profile: {
      title: 'Settings',
      description: 'Kelola profil akun owner, keamanan, dan preferensi tampilan.',
    },
  }
  const currentPage = pageDetails[page] || pageDetails.overview

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white px-6 py-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <h1 className="text-2xl font-bold text-blue-600">
            Parkir<span className="text-slate-900 dark:text-white">Temu.</span>
          </h1>
          <button
            onClick={handleLogout}
            className="rounded-xl bg-red-500 px-4 py-2 text-white"
          >
            Keluar
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl gap-8 px-6 py-8 lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="mb-8 h-fit rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:sticky lg:top-6">
          <p className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Menu Owner
          </p>
          <nav className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
            {[
              { label: 'Ringkasan', path: '/owner-dashboard', page: 'overview', icon: '⌂' },
              { label: 'Lokasi Parkir', path: '/owner-dashboard/locations', page: 'locations', icon: '⌖' },
              { label: 'Pembayaran & Karcis', path: '/owner-dashboard/bookings', page: 'bookings', icon: '▤' },
              { label: 'Riwayat', path: '/owner-dashboard/history', page: 'history', icon: '◷' },
              { label: 'Profil', path: '/owner-dashboard/profile', page: 'profile', icon: '♙' },
            ].map((item) => (
              <NavLink
                key={item.page}
                to={item.path}
                end={item.page === 'overview'}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`
                }
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
              {currentPage.title}
            </h2>
            <p className="mt-2 text-slate-500 dark:text-slate-400">
              {currentPage.description}
            </p>
          </div>

        {page === 'overview' && (
          <>
            <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-slate-500">Total Lokasi</p>
            <h3 className="mt-3 text-3xl font-bold dark:text-white">{locations.length}</h3>
          </div>
          <div className="rounded-2xl border bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-slate-500">Total Slot Parkir</p>
            <h3 className="mt-3 text-3xl font-bold text-blue-600">{totalSlots}</h3>
          </div>
          <div className="rounded-2xl border bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-slate-500">Booking Masuk</p>
            <h3 className="mt-3 text-3xl font-bold text-green-600">{activeOwnerBookings.length}</h3>
          </div>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              <Link
                to="/owner-dashboard/locations"
                className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <h3 className="text-lg font-bold">Kelola lokasi parkir</h3>
                <p className="mt-2 text-sm text-slate-500">
                  Tambah tempat parkir dan atur informasi tarif serta kapasitas.
                </p>
                <span className="mt-4 inline-block text-sm font-bold text-blue-600">
                  Buka lokasi →
                </span>
              </Link>
              <Link
                to="/owner-dashboard/bookings"
                className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <h3 className="text-lg font-bold">Pembayaran & karcis</h3>
                <p className="mt-2 text-sm text-slate-500">
                  {activeOwnerBookings.length} pesanan aktif.
                </p>
                <span className="mt-4 inline-block text-sm font-bold text-blue-600">
                  Buka pesanan →
                </span>
              </Link>
            </div>
          </>
        )}

        {page === 'locations' && (
        <section
          id="parking-locations"
          className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h3 className="text-xl font-bold dark:text-white">Tambah Tempat Parkir</h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Lokasi yang disimpan akan langsung tersedia di halaman pencarian.
          </p>

          <form onSubmit={handleAddParkingLocation} className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-sm font-medium">
              Nama lokasi
              <input
                name="name"
                value={parkingForm.name}
                onChange={handleParkingFormChange}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label className="text-sm font-medium">
              Alamat lengkap
              <input
                name="address"
                value={parkingForm.address}
                onChange={handleParkingFormChange}
                required
                disabled={addressLookup.status === 'loading'}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label className="text-sm font-medium">
              Wilayah
              <input
                name="area"
                value={parkingForm.area}
                onChange={handleParkingFormChange}
                required
                placeholder="Contoh: Banda Aceh"
                disabled={addressLookup.status === 'loading'}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <label className="text-sm font-medium">
              Kapasitas slot
              <input
                name="capacity"
                type="number"
                min="1"
                step="1"
                value={parkingForm.capacity}
                onChange={handleParkingFormChange}
                required
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
              />
            </label>

            <div className="md:col-span-2">
              <p className="mb-2 text-sm font-medium">Jenis kendaraan dan tarif per jam (Rp)</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    name="motorcycle"
                    type="checkbox"
                    checked={parkingForm.motorcycle}
                    onChange={handleParkingFormChange}
                  />
                  Motor
                  <input
                    aria-label="Tarif motor per jam"
                    name="priceMotor"
                    type="number"
                    min="0"
                    step="500"
                    required={parkingForm.motorcycle}
                    value={parkingForm.priceMotor}
                    onChange={handleParkingFormChange}
                    disabled={!parkingForm.motorcycle}
                    className="ml-auto w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    name="car"
                    type="checkbox"
                    checked={parkingForm.car}
                    onChange={handleParkingFormChange}
                  />
                  Mobil
                  <input
                    aria-label="Tarif mobil per jam"
                    name="priceCar"
                    type="number"
                    min="0"
                    step="500"
                    required={parkingForm.car}
                    value={parkingForm.priceCar}
                    onChange={handleParkingFormChange}
                    disabled={!parkingForm.car}
                    className="ml-auto w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>
              </div>
            </div>

            <div className="md:col-span-2">
              <p className="text-sm font-medium">Pilih titik lokasi di peta</p>
              <p className="mb-2 mt-1 text-xs text-slate-500">
                Tekan peta pada posisi tempat parkir. Penanda biru menunjukkan titik yang dipilih.
              </p>
              <div className="h-80 overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
                <MapContainer
                  center={[5.56, 95.34]}
                  zoom={13}
                  scrollWheelZoom
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <ParkingLocationPicker
                    position={selectedPosition}
                    onSelect={({ latitude, longitude }) => {
                      setParkingForm((previous) => ({
                        ...previous,
                        latitude,
                        longitude,
                        address: '',
                        area: '',
                      }))
                      setAddressLookup({
                        status: 'loading',
                        message: 'Mencari alamat dan wilayah...',
                      })
                    }}
                  />
                </MapContainer>
              </div>
              <p role="status" className="mt-2 text-xs text-slate-500">
                {selectedPosition
                  ? `Titik terpilih: ${parkingForm.latitude}, ${parkingForm.longitude}`
                  : 'Belum memilih titik lokasi.'}
              </p>
              {addressLookup.message && (
                <p
                  role={addressLookup.status === 'error' ? 'alert' : 'status'}
                  className={`mt-1 text-xs ${
                    addressLookup.status === 'error'
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-slate-500'
                  }`}
                >
                  {addressLookup.message}
                </p>
              )}
              <p className="mt-2 text-xs text-slate-500">
                Alamat dicari melalui OpenStreetMap Nominatim. Lihat{' '}
                <a
                  href="https://operations.osmfoundation.org/policies/nominatim/"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline"
                >
                  kebijakan penggunaan
                </a>
                . Pencarian dibatasi satu permintaan per detik di sesi ini;
                penggunaan multi-pengguna sebaiknya memakai proxy dan cache bersama.
              </p>
            </div>

            {locationError && (
              <p role="alert" className="text-sm text-red-600 md:col-span-2">
                {locationError}
              </p>
            )}

            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-3 font-bold text-white hover:bg-blue-700 md:col-span-2"
            >
              Simpan Tempat Parkir
            </button>
          </form>

          {locations.length > 0 && (
            <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
              <h4 className="font-bold">Lokasi yang dikelola</h4>
              <ul className="mt-3 space-y-2 text-sm">
                {locations.map((location) => (
                  <li key={location.id} className="flex flex-wrap justify-between gap-2">
                    <span>{location.name} · {location.address}</span>
                    <span className="text-slate-500">
                      {getAvailableSlots(location, bookings)} / {location.capacity} slot tersedia · {location.area}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
        )}

        {page === 'bookings' && (
        <section
          id="owner-bookings"
          className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="mb-5">
            <h3 className="text-xl font-bold dark:text-white">Pembayaran dan Karcis</h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pesanan tampil setelah kode pembayaran atau karcis dibuat. Booking otomatis diterima jika slot tersedia.
            </p>
          </div>

          <form onSubmit={handleCheckIn} className="mb-5 flex flex-wrap gap-2">
            <label htmlFor="ticket-code-check-in" className="sr-only">
              Kode pembayaran atau karcis
            </label>
            <input
              id="ticket-code-check-in"
              value={ticketCodeInput}
              onChange={(event) => {
                setTicketCodeInput(event.target.value)
                setActionError('')
                setActionNotice('')
              }}
              placeholder="Masukkan kode BYR- (pembayaran) atau PT- (karcis)"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="submit"
              disabled={!ticketCodeInput.trim()}
              className="rounded-xl bg-blue-600 px-4 py-2 font-bold text-white disabled:opacity-50"
            >
              {ticketCodeInput.trim().toUpperCase().startsWith('BYR-')
                ? 'Konfirmasi Pembayaran'
                : 'Check-in'}
            </button>
          </form>
          <p className="-mt-3 mb-4 text-xs text-slate-500 dark:text-slate-400">
            Masukkan BYR- setelah menerima uang tunai untuk mengonfirmasi pembayaran dan menerbitkan karcis. Masukkan PT- untuk check-in.
          </p>

          {actionError && (
            <p role="alert" className="mb-4 text-sm text-red-600">{actionError}</p>
          )}
          {actionNotice && (
            <p role="status" className="mb-4 text-sm text-emerald-600">{actionNotice}</p>
          )}

          {bookingError ? (
            <p role="alert" className="text-sm text-red-600">{bookingError}</p>
          ) : activeOwnerBookings.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Tidak ada pesanan aktif dengan kode pembayaran atau karcis.
            </p>
          ) : (
            <div className="space-y-4">
              {activeOwnerBookings.map((booking) => (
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
                      <p className="mt-1 text-xs text-slate-500">
                        Kendaraan: {booking.vehicle} · Metode: {booking.paymentMethod}
                      </p>
                      {booking.paymentCode && (
                        <p className="mt-1 text-xs font-bold tracking-wider text-blue-700 dark:text-blue-300">
                          Kode pembayaran: {booking.paymentCode}
                        </p>
                      )}
                      <p className="mt-1 text-xs font-semibold">
                        Status parkir: {
                          booking.bookingStatus === 'completed'
                            ? 'Selesai'
                            : booking.bookingStatus === 'cancelled'
                              ? 'Dibatalkan'
                            : booking.bookingStatus === 'checked-in'
                              ? 'Sedang parkir'
                              : 'Booking diterima'
                        }
                      </p>
                    </div>
                    <div className="text-sm sm:text-right">
                      <p className="font-bold">{booking.price || 'Tarif tidak tersedia'}</p>
                      <p className={booking.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600'}>
                        {booking.paymentStatus === 'paid'
                          ? 'Pembayaran diterima'
                          : 'Menunggu pembayaran tunai'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {booking.paymentStatus !== 'paid' &&
                      booking.bookingStatus !== 'cancelled' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleConfirmPayment(booking)}
                          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
                        >
                          Konfirmasi Tunai & Terbitkan Karcis
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(booking)}
                          className="rounded-lg border border-red-300 px-4 py-2 text-sm font-bold text-red-600"
                        >
                          Batalkan & Lepas Slot
                        </button>
                      </>
                    )}
                    {booking.ticketCode &&
                      booking.bookingStatus !== 'completed' &&
                      booking.bookingStatus !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => handleCompleteParking(booking)}
                        className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700"
                      >
                        Selesai Parkir & Lepas Slot
                      </button>
                    )}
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
                      <p className="mt-2 text-sm">{booking.parkingName}</p>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {booking.userName} · {booking.vehicle} · {booking.price}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Diterbitkan: {new Date(booking.ticketIssuedAt).toLocaleString('id-ID')}
                      </p>
                      {booking.ticketStatus === 'used' ||
                      booking.bookingStatus === 'completed' ? (
                        <p className="mt-3 text-sm font-bold text-slate-600 dark:text-slate-300">
                          Karcis selesai dan sudah digunakan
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
        )}

        {page === 'history' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            {bookingError ? (
              <p role="alert" className="text-sm text-red-600">{bookingError}</p>
            ) : historyBookings.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Belum ada booking yang selesai atau dibatalkan.
              </p>
            ) : (
              <div className="space-y-4">
                {historyBookings.map((booking) => (
                  <article
                    key={booking.id}
                    className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                  >
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <h3 className="font-bold">{booking.parkingName}</h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {booking.userName || 'Pengguna'} · {booking.userEmail || '-'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Kendaraan: {booking.vehicle} · Metode: {booking.paymentMethod}
                        </p>
                      </div>
                      <div className="text-sm sm:text-right">
                        <p className="font-bold">{booking.price || 'Tarif tidak tersedia'}</p>
                        <p className="font-semibold text-slate-600 dark:text-slate-300">
                          {booking.bookingStatus === 'cancelled'
                            ? 'Booking dibatalkan'
                            : 'Parkir selesai · Karcis digunakan'}
                        </p>
                      </div>
                    </div>
                    {booking.ticketCode && (
                      <p className="mt-3 text-sm font-bold tracking-wider">
                        Karcis: {booking.ticketCode}
                      </p>
                    )}
                    {booking.completedAt && (
                      <p className="mt-1 text-xs text-slate-500">
                        Selesai: {new Date(booking.completedAt).toLocaleString('id-ID')}
                      </p>
                    )}
                    {booking.cancelledAt && (
                      <p className="mt-1 text-xs text-slate-500">
                        Dibatalkan: {new Date(booking.cancelledAt).toLocaleString('id-ID')}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {page === 'profile' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <ProfileSettings
              accountType="operator"
              isDark={isDark}
              toggleTheme={toggleTheme}
              onLogout={handleLogout}
            />
          </section>
        )}

        </main>
      </div>
    </div>
  )
}
