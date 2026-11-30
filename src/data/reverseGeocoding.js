const DEFAULT_REVERSE_GEOCODING_ENDPOINT =
  'https://nominatim.openstreetmap.org/reverse'
const CACHE_STORAGE_KEY = 'parkirTemuGeocodingCache'
const LAST_REQUEST_STORAGE_KEY = 'parkirTemuGeocodingLastRequest'
const MIN_REQUEST_INTERVAL = 1000

let lastRequestAt = 0
let requestQueue = Promise.resolve()

function waitForRequestSlot(signal) {
  const request = requestQueue.then(async () => {
    if (signal.aborted) {
      throw new DOMException('Lookup dibatalkan.', 'AbortError')
    }

    const storedLastRequest = Number(
      localStorage.getItem(LAST_REQUEST_STORAGE_KEY),
    ) || 0
    const lastRequest = Math.max(lastRequestAt, storedLastRequest)
    const delay = Math.max(0, MIN_REQUEST_INTERVAL - (Date.now() - lastRequest))

    if (delay > 0) {
      await new Promise((resolve, reject) => {
        const handleAbort = () => {
          window.clearTimeout(timeout)
          reject(new DOMException('Lookup dibatalkan.', 'AbortError'))
        }
        const timeout = window.setTimeout(() => {
          signal.removeEventListener('abort', handleAbort)
          resolve()
        }, delay)
        signal.addEventListener('abort', handleAbort, { once: true })
      })
    }

    if (signal.aborted) {
      throw new DOMException('Lookup dibatalkan.', 'AbortError')
    }

    lastRequestAt = Date.now()
    localStorage.setItem(
      LAST_REQUEST_STORAGE_KEY,
      String(lastRequestAt),
    )
  })

  requestQueue = request.catch(() => {})
  return request
}

function findArea(address) {
  return (
    address.neighbourhood ||
    address.suburb ||
    address.city_district ||
    address.city ||
    address.town ||
    address.village ||
    address.municipality ||
    address.county ||
    address.state_district ||
    address.state ||
    ''
  )
}

export async function reverseGeocode(latitude, longitude, signal) {
  const endpoint =
    window.PARKIRTEMU_GEOCODING_ENDPOINT ||
    DEFAULT_REVERSE_GEOCODING_ENDPOINT
  const cacheKey = `${endpoint}:${latitude.toFixed(6)},${longitude.toFixed(6)}`
  const cache = JSON.parse(localStorage.getItem(CACHE_STORAGE_KEY) || '{}')

  if (cache[cacheKey]) return cache[cacheKey]

  await waitForRequestSlot(signal)

  const url = new URL(endpoint)
  url.searchParams.set('format', 'jsonv2')
  url.searchParams.set('lat', String(latitude))
  url.searchParams.set('lon', String(longitude))
  url.searchParams.set('zoom', '18')
  url.searchParams.set('addressdetails', '1')
  url.searchParams.set('accept-language', 'id')

  const response = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' },
    referrerPolicy: 'origin',
  })

  if (!response.ok) {
    throw new Error(`Layanan alamat mengembalikan status ${response.status}.`)
  }

  const result = await response.json()
  const resolvedAddress = result.display_name
  const resolvedArea = findArea(result.address || {})

  if (!resolvedAddress || !resolvedArea) {
    throw new Error('Alamat atau wilayah tidak ditemukan untuk titik ini.')
  }

  const location = { address: resolvedAddress, area: resolvedArea }
  localStorage.setItem(
    CACHE_STORAGE_KEY,
    JSON.stringify({ ...cache, [cacheKey]: location }),
  )
  return location
}
