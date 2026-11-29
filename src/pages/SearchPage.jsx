
import { useMemo, useState } from 'react'
import Navbar from '../components/Navbar'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet'

import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import L from 'leaflet'

const parkingIcon = new L.Icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

// Data lokasi parkir Banda Aceh.
// Koordinat merupakan titik pendekatan dan perlu dicek kembali.
// Kapasitas dan tarif yang belum terverifikasi tidak dibuat-buat.

const parkingLocations = [
  {
    id: 1,
    name: 'Parkir ICT USK',
    address: 'Kopelma Darussalam, Banda Aceh',
    area: 'USK Darussalam',
    position: [5.570192, 95.367378], // sementara, perlu koordinat tepat
    motorcycle: true,
    car: true,
    capacity: null,
    priceMotor: 0,
    priceCar: 0,
    priceInfo: 'Gratis',
  },
  {
    id: 2,
    name: 'Parkir AAC USK',
    address: 'Kopelma Darussalam, Banda Aceh',
    area: 'USK Darussalam',
    position: [5.570245, 95.368510],
    motorcycle: true,
    car: true,
    capacity: null,
    priceMotor: 0,
    priceCar: 0,
    priceInfo: 'Gratis',
  },
  {
    id: 3,
    name: 'Parkir Perpustakaan USK',
    address: 'Kopelma Darussalam, Banda Aceh',
    area: 'USK Darussalam',
    position: [5.571240, 95.370599], // sementara, perlu koordinat tepat
    motorcycle: true,
    car: true,
    capacity: null,
    priceMotor: 0,
    priceCar: 0,
    priceInfo: 'Gratis',
  },
  {
    id: 4,
    name: 'CBD Park',
    address: 'Kampung Baru, Baiturrahman, Banda Aceh',
    area: 'Pusat Kota',
    position: [5.553890, 95.318189], // sementara, perlu koordinat tepat
    motorcycle: true,
    car: true,
    capacity: null,
    priceMotor: 2000,
    priceCar: 5000,
    priceInfo: 'Tarif simulasi per jam',
  },
  {
    id: 5,
    name: 'Parkir Mobil RSUZA',
    address: 'Bandar Baru, Kuta Alam, Banda Aceh',
    area: 'RSUZA',
    position: [5.564531, 95.336553], // sementara, perlu koordinat tepat
    motorcycle: false,
    car: true,
    capacity: null,
    priceMotor: null,
    priceCar: 5000,
    priceInfo: 'Tarif simulasi per jam',
  },
  {
    id: 6,
    name: 'Parkir Motor RSUZA',
    address: 'Jl. Seulanga No. 19, Beurawe, Banda Aceh',
    area: 'RSUZA',
    position: [5.562439, 95.337997], // sementara, perlu koordinat tepat
    motorcycle: true,
    car: false,
    capacity: null,
    priceMotor: 2000,
    priceCar: null,
    priceInfo: 'Tarif simulasi per jam',
  },
]


function formatPrice(price) {
  if (price === null || price === undefined) {
    return 'Belum tersedia'
  }

  if (price === 0) {
    return 'Gratis'
  }

  return `Rp${price.toLocaleString('id-ID')}`
}

function MapController({ selectedParking }) {
  const map = useMap()

  if (selectedParking) {
    map.flyTo(selectedParking.position, 17, {
      duration: 1.2,
    })
  }

  return null
}

function SearchPage({ isDark, toggleTheme }) {
  const [search, setSearch] = useState('')
  const [vehicle, setVehicle] = useState('semua')
  const [area, setArea] = useState('semua')
  const [selectedParking, setSelectedParking] = useState(null)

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
            ? parking.motorcycle === true
            : vehicle === 'mobil'
            ? parking.car === true
            : true

      return matchesSearch && matchesArea && matchesVehicle
    })
  }, [search, vehicle, area])

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-white">
      <Navbar isDark={isDark} toggleTheme={toggleTheme} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">
            Cari Tempat Parkir
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Temukan tempat parkir di Banda Aceh hingga kawasan USK.
          </p>
        </div>

        {/* Filter pencarian */}
        <div className="mb-6 grid gap-3 md:grid-cols-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari lokasi parkir..."
            className="rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900"
          />

          <select
            value={vehicle}
            onChange={(e) => setVehicle(e.target.value)}
            className="rounded-xl border border-gray-300 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="semua">Semua Kendaraan</option>
            <option value="motor">Sepeda Motor</option>
            <option value="mobil">Mobil</option>
          </select>

          <select
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="rounded-xl border border-gray-300 bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-900"
          >
            <option value="semua">Semua Wilayah</option>
            <option value="Pusat Kota">Pusat Kota</option>
            <option value="Pasar Aceh">Pasar Aceh</option>
            <option value="USK Darussalam">USK Darussalam</option>
          </select>
        </div>

        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          Menampilkan {filteredLocations.length} lokasi parkir
        </p>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          {/* Daftar lokasi */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold">
              Lokasi Parkir
            </h2>

            {filteredLocations.length === 0 ? (
              <div className="rounded-xl bg-white p-6 text-center text-gray-500 dark:bg-gray-900">
                Lokasi parkir tidak ditemukan.
              </div>
            ) : (
              filteredLocations.map((parking) => {
            const price =
            vehicle === 'motor'
                ? parking.priceMotor
                : vehicle === 'mobil'
                ? parking.priceCar
                : null

                return (
                    <button
                    key={parking.id}
                    type="button"
                    onClick={() => setSelectedParking(parking)}
                    className={`w-full rounded-2xl border p-5 text-left shadow-sm transition hover:border-blue-500 hover:shadow-md ${
                        selectedParking?.id === parking.id
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30'
                        : 'border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900'
                    }`}
                    >
                   <div className="flex items-start justify-between gap-2">
                   <div>
                       <h3 className="font-bold">{parking.name}</h3>
                       <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                       {parking.address}
                       </p>
                   </div>

                    <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                        (
                            vehicle === 'motor'
                            ? parking.priceMotor
                            : parking.priceCar
                        ) === 0
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300'
                            : 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300'
                        }`}
                    >
                        {(
                        vehicle === 'motor'
                            ? parking.priceMotor
                            : parking.priceCar
                        ) === 0
                        ? 'GRATIS'
                        : 'BERBAYAR'}
                    </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Tarif
                        </p>
                        <p className="font-bold text-blue-600">
                          {formatPrice(price)}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Kapasitas
                        </p>
                        <p className="font-semibold">
                          {parking.capacity ?? 'Belum tersedia'}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                      {parking.priceInfo}
                    </p>
                  </button>
                )
              })
            )}
          </section>

          {/* Peta */}
          <section>
            <h2 className="mb-4 text-xl font-semibold">
              Peta Parkir Banda Aceh
            </h2>

            <div className="h-[520px] overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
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
                <MapController selectedParking={selectedParking} />

                {filteredLocations.map((parking) => (
                  <Marker
                    key={parking.id}
                    position={parking.position}
                    icon={parkingIcon}
                  >
                    <Popup>
                      <strong>{parking.name}</strong>
                      <br />
                      {parking.address}
                      <br />
                      Tarif:{' '}
                      {formatPrice(
                        vehicle === 'motor'
                          ? parking.priceMotor
                          : parking.priceCar
                      )}
                      <br />
                      Kapasitas:{' '}
                      {parking.capacity ?? 'Belum tersedia'}
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}

export default SearchPage
