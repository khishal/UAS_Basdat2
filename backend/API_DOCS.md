# Dokumentasi REST API — ParkirTemu Backend

Base URL: `http://localhost:5000/api`  
Autentikasi: `Authorization: Bearer <token>`

---

## 1. Health Check
| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| `GET` | `/health` | Tidak | Memeriksa status server dan koneksi Oracle Database (`200 OK` jika terhubung) |

---

## 2. Autentikasi (`/api/auth`)
| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| `POST` | `/auth/register` | Tidak | Registrasi akun `PENGENDARA` atau `PENGELOLA` |
| `POST` | `/auth/login` | Tidak | Login menggunakan email & password, mengembalikan JWT token |
| `GET` | `/auth/me` | Ya | Mengambil profil pengguna yang sedang login |

### Contoh Request `POST /auth/register`
```json
{
  "nama_lengkap": "Budi Santoso",
  "email": "budi@example.com",
  "no_telepon": "081234567890",
  "password": "password123",
  "peran": "PENGENDARA"
}
```
*(Untuk peran `PENGELOLA`, tambahkan `"nama_usaha"`, dan opsional `"alamat_usaha"`, `"no_telepon_usaha"`.)*

---

## 3. Lokasi & Slot Parkir (`/api/lokasi`)
| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| `GET` | `/lokasi` | Tidak | Cari lokasi parkir via `V_LOKASI_TERSEDIA`. Query params: `kota`, `search`, `kategori_id`, `jenis_kendaraan_id` |
| `GET` | `/lokasi/kategori` | Tidak | Daftar kategori lokasi parkir |
| `GET` | `/lokasi/jenis-kendaraan` | Tidak | Daftar jenis kendaraan |
| `GET` | `/lokasi/:id` | Tidak | Detail lokasi, jam operasional, fasilitas, dan tarif aktif |
| `GET` | `/lokasi/:id/slots` | Tidak | Daftar slot parkir pada lokasi. Query params: `jenis_kendaraan_id`, `status_slot` |

---

## 4. Kendaraan Pengguna (`/api/kendaraan`)
| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| `GET` | `/kendaraan` | Ya | Daftar kendaraan milik pengguna |
| `POST` | `/kendaraan` | Ya | Tambah kendaraan baru |
| `DELETE` | `/kendaraan/:id` | Ya | Hapus kendaraan milik pengguna |

---

## 5. Reservasi & Check-in/out (`/api/reservasi`)
| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| `POST` | `/reservasi` | Ya | Buat reservasi baru (memanggil `SP_BUAT_RESERVASI` di Oracle) |
| `GET` | `/reservasi` | Ya | Riwayat reservasi pengguna (opsional query `?status=...`) |
| `GET` | `/reservasi/:id` | Ya | Detail reservasi, pembayaran, sesi parkir, dan `LOG_STATUS_RESERVASI` |
| `PATCH` | `/reservasi/:id/batal` | Ya | Batalkan reservasi (trigger otomatis membebaskan slot) |
| `POST` | `/reservasi/:id/checkin` | Ya | Check-in kendaraan masuk (`AKTIF` + buat `RIWAYAT_PARKIR`) |
| `POST` | `/reservasi/:id/checkout` | Ya | Check-out kendaraan keluar (hitung durasi & biaya final, `SELESAI`) |

### Contoh Request `POST /reservasi`
```json
{
  "kendaraan_id": 1,
  "slot_id": 1,
  "tarif_id": 1,
  "waktu_mulai": "2026-12-01T09:00:00Z",
  "waktu_selesai": "2026-12-01T12:00:00Z"
}
```

---

## 6. Pembayaran (`/api/pembayaran`)
| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| `GET` | `/pembayaran/metode` | Tidak | Daftar metode pembayaran aktif |
| `POST` | `/pembayaran` | Ya | Proses pembayaran atomik (insert `PEMBAYARAN` + konfirmasi `RESERVASI`) |

---

## 7. Pengelola Parkir (`/api/pengelola`)
*Memerlukan token dengan peran `PENGELOLA` atau `ADMIN`.*

| Method | Endpoint | Auth | Deskripsi |
|---|---|---|---|
| `GET` | `/pengelola/lokasi` | Pengelola/Admin | Daftar lokasi milik pengelola |
| `POST` | `/pengelola/lokasi` | Pengelola/Admin | Tambah lokasi parkir baru |
| `POST` | `/pengelola/lokasi/:lokasiId/slot` | Pengelola/Admin | Tambah slot parkir baru |
| `PATCH` | `/pengelola/slot/:slotId` | Pengelola/Admin | Ubah status slot (`TERSEDIA` / `NONAKTIF`) |
| `POST` | `/pengelola/lokasi/:lokasiId/tarif` | Pengelola/Admin | Terapkan tarif baru (otomatis menutup tarif lama dalam transaksi) |
| `GET` | `/pengelola/reservasi` | Pengelola/Admin | Daftar reservasi di lokasi milik pengelola |

---

## Status Code Umum
- `200 OK`: Permintaan berhasil.
- `201 Created`: Data berhasil dibuat.
- `400 Bad Request`: Input tidak valid / melanggar aturan bisnis.
- `401 Unauthorized`: Token tidak ada atau tidak valid.
- `403 Forbidden`: Peran tidak memiliki akses.
- `404 Not Found`: Data tidak ditemukan.
- `409 Conflict`: Bentrok waktu reservasi / slot tidak tersedia / data duplikat.
- `500 / 503`: Kesalahan server atau koneksi database terputus.
