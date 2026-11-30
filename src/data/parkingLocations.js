export const PARKING_LOCATIONS_STORAGE_KEY = 'parkirTemuLocations'
export const PARKING_LOCATIONS_CHANGED_EVENT = 'parkirTemuLocationsChanged'

export const DEFAULT_PARKING_LOCATIONS = [
  {
    id: 1,
    name: 'Parkir ICT USK',
    address: 'Kopelma Darussalam, Banda Aceh',
    area: 'USK Darussalam',
    position: [5.570192, 95.367378],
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
    position: [5.571240, 95.370599],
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
    position: [5.553890, 95.318189],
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
    position: [5.564531, 95.336553],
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
    position: [5.562439, 95.337997],
    motorcycle: true,
    car: false,
    capacity: null,
    priceMotor: 2000,
    priceCar: null,
    priceInfo: 'Tarif simulasi per jam',
  },
]

function readSavedLocations() {
  const savedLocations = localStorage.getItem(PARKING_LOCATIONS_STORAGE_KEY)
  if (!savedLocations) return []

  const locations = JSON.parse(savedLocations)
  if (!Array.isArray(locations)) {
    throw new Error('Data lokasi parkir tidak valid.')
  }

  return locations
}

export function getParkingLocations() {
  return [...DEFAULT_PARKING_LOCATIONS, ...readSavedLocations()]
}

export function getAvailableSlots(parking, bookings) {
  if (parking.capacity === null || parking.capacity === undefined) {
    return null
  }

  const activeBookings = bookings.filter(
    (booking) =>
      String(booking.parkingId) === String(parking.id) &&
      booking.bookingStatus !== 'completed' &&
      booking.bookingStatus !== 'cancelled',
  ).length

  return Math.max(0, Number(parking.capacity) - activeBookings)
}

export function saveParkingLocation(location) {
  const locations = readSavedLocations()
  locations.unshift(location)
  localStorage.setItem(
    PARKING_LOCATIONS_STORAGE_KEY,
    JSON.stringify(locations),
  )
  window.dispatchEvent(new Event(PARKING_LOCATIONS_CHANGED_EVENT))
}
