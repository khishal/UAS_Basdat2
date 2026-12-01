const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

export const TOKEN_STORAGE_KEY = 'parkirTemuToken';

export function getToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.message || `Request gagal (${response.status})`);
  }

  return payload;
}

/**
 * Mengelompokkan baris V_LOKASI_TERSEDIA (per lokasi + jenis kendaraan)
 * menjadi objek lokasi parkir yang dipakai SearchPage & OwnerDashboard.
 */
export function mapLocationsFromApi(rows = []) {
  const map = new Map();

  for (const row of rows) {
    const id = row.LOKASI_ID;
    if (!map.has(id)) {
      map.set(id, {
        id,
        name: row.NAMA_LOKASI,
        address: row.ALAMAT,
        area: row.KOTA,
        position: [Number(row.LATITUDE), Number(row.LONGITUDE)],
        motorcycle: false,
        car: false,
        capacity: 0,
        availableSlots: 0,
        priceMotor: null,
        priceCar: null,
        motorTarifId: null,
        carTarifId: null,
        priceInfo: 'Tarif per jam',
      });
    }

    const loc = map.get(id);
    const jenis = String(row.NAMA_JENIS || '').toLowerCase();
    const totalSlot = Number(row.TOTAL_SLOT || 0);
    const tersedia = Number(row.SLOT_TERSEDIA || 0);

    loc.capacity += totalSlot;
    loc.availableSlots += tersedia;

    if (jenis.includes('motor')) {
      loc.motorcycle = true;
      loc.priceMotor =
        row.TARIF_PER_JAM !== null && row.TARIF_PER_JAM !== undefined
          ? Number(row.TARIF_PER_JAM)
          : null;
      loc.motorTarifId = row.TARIF_ID;
    } else if (jenis.includes('mobil')) {
      loc.car = true;
      loc.priceCar =
        row.TARIF_PER_JAM !== null && row.TARIF_PER_JAM !== undefined
          ? Number(row.TARIF_PER_JAM)
          : null;
      loc.carTarifId = row.TARIF_ID;
    }
  }

  return Array.from(map.values());
}

/**
 * Memetakan baris RESERVASI dari backend ke bentuk booking yang dipakai UI Frontend.
 */
export function mapBookingFromApi(row) {
  const oracleStatus = String(row.STATUS_RESERVASI || '').toUpperCase();
  let bookingStatus = 'confirmed';
  if (oracleStatus === 'AKTIF') bookingStatus = 'checked-in';
  else if (oracleStatus === 'SELESAI') bookingStatus = 'completed';
  else if (oracleStatus === 'DIBATALKAN' || oracleStatus === 'KEDALUWARSA')
    bookingStatus = 'cancelled';

  const isPaid =
    oracleStatus === 'DIKONFIRMASI' ||
    oracleStatus === 'AKTIF' ||
    oracleStatus === 'SELESAI';

  const jenisLower = String(row.JENIS_KENDARAAN || '').toLowerCase();
  const vehicle = jenisLower.includes('motor')
    ? 'motor'
    : jenisLower.includes('mobil')
      ? 'mobil'
      : 'semua';

  return {
    id: row.RESERVASI_ID,
    bookingCode: row.KODE_RESERVASI,
    ticketCode: isPaid ? row.KODE_RESERVASI : undefined,
    paymentCode: !isPaid ? row.KODE_RESERVASI : undefined,
    parkingId: row.LOKASI_ID,
    parkingName: row.NAMA_LOKASI,
    parkingAddress: row.ALAMAT,
    slotId: row.SLOT_ID,
    slotCode: row.KODE_SLOT,
    vehicle,
    platNomor: row.PLAT_NOMOR,
    userId: row.PENGGUNA_ID,
    userName: row.NAMA_PENGENDARA,
    price: row.ESTIMASI_BIAYA
      ? `Rp${Number(row.ESTIMASI_BIAYA).toLocaleString('id-ID')}`
      : 'Lihat tarif lokasi',
    bookingStatus,
    paymentStatus: isPaid ? 'paid' : 'pending',
    oracleStatus,
    createdAt: row.DIBUAT_PADA,
    parkingStartedAt: row.WAKTU_MASUK || null,
    completedAt: row.WAKTU_KELUAR || null,
  };
}

export function mapUserFromApi(user) {
  return {
    id: user.penggunaId ?? user.PENGGUNA_ID,
    name: user.namaLengkap ?? user.NAMA_LENGKAP,
    email: user.email ?? user.EMAIL,
    phone: user.noTelepon ?? user.NO_TELEPON ?? '',
    role:
      (user.peran ?? user.PERAN) === 'PENGELOLA' ? 'operator' : 'user',
    pengelolaId: user.pengelolaId ?? user.PENGELOLA_ID ?? null,
    namaUsaha: user.namaUsaha ?? user.NAMA_USAHA ?? null,
  };
}
