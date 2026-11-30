export const BOOKINGS_STORAGE_KEY = 'parkirTemuBookings'
export const BOOKINGS_CHANGED_EVENT = 'parkirTemuBookingsChanged'

export function getBookings() {
  const savedBookings = localStorage.getItem(BOOKINGS_STORAGE_KEY)
  if (!savedBookings) return []

  const bookings = JSON.parse(savedBookings)
  if (!Array.isArray(bookings)) {
    throw new Error('Data pemesanan tidak valid.')
  }

  return bookings
}

export function saveBooking(booking) {
  const bookings = getBookings()
  const existingIndex = bookings.findIndex(
    (savedBooking) => savedBooking.id === booking.id,
  )

  if (existingIndex === -1) {
    bookings.unshift(booking)
  } else {
    bookings[existingIndex] = booking
  }

  localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings))
  window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT))
}
