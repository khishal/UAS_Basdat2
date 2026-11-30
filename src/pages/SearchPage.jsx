
import { useMemo, useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/Navbar'
import UserDashboardNav from '../components/UserDashboardNav'

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet'
import {
  DEFAULT_PARKING_LOCATIONS,
  PARKING_LOCATIONS_CHANGED_EVENT,
  PARKING_LOCATIONS_STORAGE_KEY,
  getParkingLocations,
  getAvailableSlots,
} from '../data/parkingLocations'
import {
  BOOKINGS_CHANGED_EVENT,
  BOOKINGS_STORAGE_KEY,
  getBookings,
} from '../data/bookings'

import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import L from 'leaflet'

// Konfigurasi marker Leaflet
const parkingIcon = new L.Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

function formatPrice(price) {
  if (price === null || price === undefined) {
    return 'Belum tersedia'
  }

  if (price === 0) {
    return 'Gratis'
  }

  return `Rp${price.toLocaleString('id-ID')}/jam`
}

// Mengatur perpindahan peta saat kartu dipilih
function MapController({ selectedParking }) {
  const map = useMap()

  useEffect(() => {
    if (selectedParking) {
      map.flyTo(selectedParking.position, 17, {
        duration: 1.2,
      })
    }
  }, [selectedParking, map])

  return null
}

export default function SearchPage({ isDark, toggleTheme }) {
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [vehicle, setVehicle] = useState('semua')
  const [area, setArea] = useState('semua')
  const [selectedParking, setSelectedParking] = useState(null)
  const [parkingData, setParkingData] = useState(() => {
    try {
      return { locations: getParkingLocations(), error: '' }
    } catch {
      return {
        locations: DEFAULT_PARKING_LOCATIONS,
        error: 'Lokasi tambahan tidak dapat dimuat dari penyimpanan browser.',
      }
    }
  })
  const [bookings, setBookings] = useState(() => {
    try {
      return getBookings()
    } catch {
      return []
    }
  })
  const [bookingError, setBookingError] = useState('')
  const parkingLocations = parkingData.locations

  // Periksa status login
  const [currentUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('currentUser'))
    } catch {
      return null
    }
  })

  const isLoggedIn = Boolean(currentUser)

  useEffect(() => {
    const refreshLocations = () => {
      try {
        setParkingData({ locations: getParkingLocations(), error: '' })
      } catch {
        setParkingData({
          locations: DEFAULT_PARKING_LOCATIONS,
          error: 'Lokasi tambahan tidak dapat dimuat dari penyimpanan browser.',
        })
      }
    }

    const handleStorage = (event) => {
      if (event.key === PARKING_LOCATIONS_STORAGE_KEY || event.key === null) {
        refreshLocations()
      }
    }

    window.addEventListener(PARKING_LOCATIONS_CHANGED_EVENT, refreshLocations)
    window.addEventListener('storage', handleStorage)

    return () => {
      window.removeEventListener(PARKING_LOCATIONS_CHANGED_EVENT, refreshLocations)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  useEffect(() => {
    const refreshBookings = () => {
      try {
        setBookings(getBookings())
        setBookingError('')
      } catch {
        setBookingError('Data booking tidak dapat dibaca. Coba muat ulang halaman.')
      }
    }

    const handleStorage = (event) => {
      if (event.key === BOOKINGS_STORAGE_KEY || event.key === null) {
        refreshBookings()
      }
    }

    window.addEventListener(BOOKINGS_CHANGED_EVENT, refreshBookings)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener(BOOKINGS_CHANGED_EVENT, refreshBookings)
      window.removeEventListener('storage', handleStorage)
    }
  }, [])

  // Filter lokasi parkir
  const filteredLocations = useMemo(() => {
    return parkingLocations.filter((parking) => {
      const keyword = search.toLowerCase()

      const matchesSearch =
        parking.name.toLowerCase().includes(keyword) ||
        parking.address.toLowerCase().includes(keyword)

      const matchesArea =
        area === 'semua' || parking.area === area

      const matchesVehicle =
        vehicle === 'motor'
          ? parking.motorcycle
          : vehicle === 'mobil'
            ? parking.car
            : true

      return matchesSearch && matchesArea && matchesVehicle
    })
  }, [search, vehicle, area, parkingLocations])

  // Harga sesuai kendaraan
  const getPriceText = (parking) => {
    if (vehicle === 'motor') {
      return formatPrice(parking.priceMotor)
    }

    if (vehicle === 'mobil') {
      return formatPrice(parking.priceCar)
    }

    return `Motor: ${formatPrice(parking.priceMotor)} · Mobil: ${formatPrice(parking.priceCar)}`
  }

  // Proses pemesanan
  const handleBooking = (parking) => {
    if (getAvailableSlots(parking, bookings) === 0) {
      setBookingError('Tempat parkir ini sedang penuh. Silakan pilih lokasi lain.')
      return
    }

    const booking = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      parkingId: parking.id,
      parkingName: parking.name,
      parkingAddress: parking.address,
      vehicle,
      price: getPriceText(parking),
      userId: currentUser?.id,
      userName: currentUser?.name,
      userEmail: currentUser?.email,
    }

    localStorage.setItem('pendingBooking', JSON.stringify(booking))
    setBookingError('')
    if (!currentUser) {
      navigate('/login', { state: { from: '/search' } })
      return
    }

    navigate('/payment')
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-white">
      {currentUser?.role !== 'user' && (
        <Navbar isDark={isDark} toggleTheme={toggleTheme} />
      )}

      <main className="mx-auto max-w-[1600px] px-4 py-7 sm:px-6 lg:px-8">
        {currentUser?.role === 'user' && (
          <div className="mb-6">
            <UserDashboardNav />
          </div>
        )}

        {/* Header */}
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-blue-600" />
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
                ParkirTemu Explorer
              </span>
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              Temukan Parkir Terdekat
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Cari lokasi parkir terbaik di Banda Aceh dengan mudah.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {currentUser.name}
              </div>
            ) : (
              <Link
                to="/login"
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                Masuk / Daftar
              </Link>
            )}
          </div>
        </div>

        {/* Search dan Filter */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr]">

            {/* Search */}
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg">
                🔍
              </span>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama atau alamat parkir..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            {/* Filter kendaraan */}
            <select
              value={vehicle}
              onChange={(e) => setVehicle(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="semua">🚗 Semua Kendaraan</option>
              <option value="motor">🏍️ Sepeda Motor</option>
              <option value="mobil">🚘 Mobil</option>
            </select>

            {/* Filter wilayah */}
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="semua">📍 Semua Wilayah</option>
              {[...new Set(parkingLocations.map((parking) => parking.area))]
                .filter(Boolean)
                .map((parkingArea) => (
                  <option key={parkingArea} value={parkingArea}>
                    {parkingArea}
                  </option>
                ))}
            </select>

          </div>
        </section>

        {parkingData.error && (
          <p role="alert" className="mb-6 text-sm text-red-600">
            {parkingData.error}
          </p>
        )}
        {bookingError && (
          <p role="alert" className="mb-6 text-sm text-red-600">
            {bookingError}
          </p>
        )}

        {/* Informasi hasil */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold">Hasil Pencarian</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Ditemukan {filteredLocations.length} lokasi parkir
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
            Banda Aceh, Aceh
          </span>
        </div>

        {/* Layout utama: daftar dan peta */}
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(340px,0.85fr)_minmax(0,1.5fr)]">

          {/* PANEL DAFTAR PARKIR */}
          <section className="min-w-0">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                Lokasi Parkir
              </h2>

              <span className="text-xs text-slate-500 dark:text-slate-400">
                Pilih lokasi
              </span>
            </div>

            <div className="space-y-3 lg:max-h-[680px] lg:overflow-y-auto lg:pr-2">

              {filteredLocations.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-3 text-4xl">🔎</div>
                  <h3 className="font-bold">
                    Lokasi tidak ditemukan
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Coba kata kunci atau filter lainnya.
                  </p>
                  <button
                    onClick={() => {
                      setSearch('')
                      setVehicle('semua')
                      setArea('semua')
                      setSelectedParking(null)
                    }}
                    className="mt-4 text-sm font-bold text-blue-600 hover:underline"
                  >
                    Reset pencarian
                  </button>
                </div>
              ) : (
                filteredLocations.map((parking) => {
                  const isSelected =
                    selectedParking?.id === parking.id

                  return (
                    <article
                      key={parking.id}
                      onClick={() => setSelectedParking(parking)}
                      className={`cursor-pointer rounded-2xl border p-4 transition-all duration-200 ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50 shadow-md shadow-blue-500/10 dark:bg-blue-950/30'
                          : 'border-slate-200 bg-white hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="mb-1 flex items-center gap-2">
                            <span className="text-lg">🅿️</span>
                            <h3 className="font-bold">
                              {parking.name}
                            </h3>
                          </div>

                          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                            📍 {parking.address}
                          </p>
                        </div>

                        <span className="shrink-0 rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-bold text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                          {parking.motorcycle && parking.car
                            ? 'Motor & Mobil'
                            : parking.car
                              ? 'Mobil'
                              : 'Motor'}
                        </span>
                      </div>

                      <div className="my-4 grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Tarif Parkir
                          </p>
                          <p className="mt-1 text-sm font-bold text-blue-600">
                            {getPriceText(parking)}
                          </p>
                        </div>

                        <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Slot tersedia
                          </p>
                          <p className="mt-1 text-sm font-bold">
                            {getAvailableSlots(parking, bookings) === null
                              ? 'Tidak terbatas'
                              : `${getAvailableSlots(parking, bookings)} / ${parking.capacity}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {parking.priceInfo}
                        </span>

                        <button
                          type="button"
                          disabled={getAvailableSlots(parking, bookings) === 0}
                          onClick={(e) => {
                            e.stopPropagation()
                            handleBooking(parking)
                          }}
                          className="rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {getAvailableSlots(parking, bookings) === 0
                            ? 'Penuh'
                            : 'Pesan Parkir →'}
                        </button>
                      </div>
                    </article>
                  )
                })
              )}

            </div>
          </section>

          {/* PANEL PETA */}
          <section className="min-w-0 lg:sticky lg:top-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                Peta Lokasi
              </h2>

              <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                OpenStreetMap
              </span>
            </div>

            <div className="relative h-[420px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 shadow-sm dark:border-slate-800 sm:h-[520px] lg:h-[680px]">
              <MapContainer
                center={[5.56, 95.34]}
                zoom={13}
                scrollWheelZoom={true}
                className="h-full w-full"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <MapController selectedParking={selectedParking} />

                {filteredLocations.map((parking) => (
                  <Marker
                    key={parking.id}
                    position={parking.position}
                    icon={parkingIcon}
                    eventHandlers={{
                      click: () => setSelectedParking(parking),
                    }}
                  >
                    <Popup>
                      <div className="min-w-[180px]">
                        <strong>{parking.name}</strong>
                        <p className="mt-1 text-xs">
                          {parking.address}
                        </p>
                        <p className="mt-2 text-xs">
                          Tarif: {getPriceText(parking)}
                        </p>
                        <p className="mt-1 text-xs">
                          Slot: {getAvailableSlots(parking, bookings) ?? 'Tidak terbatas'}
                        </p>
                        <button
                          type="button"
                          disabled={getAvailableSlots(parking, bookings) === 0}
                          onClick={() => handleBooking(parking)}
                          className="mt-3 w-full rounded-lg bg-blue-600 px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {getAvailableSlots(parking, bookings) === 0 ? 'Penuh' : 'Pesan Parkir'}
                        </button>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>

              {/* Informasi jumlah marker */}
              <div className="absolute bottom-4 left-4 z-[1000] rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
                <p className="text-xs font-semibold">
                  📍 {filteredLocations.length} lokasi ditampilkan
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-slate-400">
              Klik kartu lokasi atau marker pada peta untuk melihat posisi parkir.
            </p>
          </section>

        </div>

        {/* Disclaimer data */}
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
          <strong>Informasi:</strong> Data lokasi, tarif, dan kapasitas saat ini masih berupa data simulasi untuk keperluan pengembangan aplikasi. Informasi ketersediaan parkir belum terhubung dengan database.
        </div>

      </main>
    </div>
  )
}
