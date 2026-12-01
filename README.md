# ParkirTemu

Aplikasi berbasis web untuk membantu pengguna menemukan lokasi parkir, melihat ketersediaan slot, dan melakukan reservasi parkir secara lebih mudah. ParkirTemu juga menyediakan fasilitas pengelolaan lokasi, slot, tarif, serta reservasi bagi pengelola parkir.

## Identitas Kelompok

**Kelompok:** [Nomor/Nama Kelompok]

| No. | Nama Anggota | NPM |
|---|---|---|
| 1 | As-Sajadah Khaira | 250810701100005 |
| 2 | Reza Nurhakim | 250810701100054 |
| 3 | Muhammad Khishal Ardana | 250810701100070 |

## 1. Deskripsi Project

ParkirTemu merupakan aplikasi berbasis web yang dirancang untuk membantu pengguna mencari dan melakukan reservasi tempat parkir. Pengguna dapat melihat informasi lokasi parkir, jenis kendaraan yang dilayani, ketersediaan slot, fasilitas, jam operasional, serta tarif parkir.

Aplikasi ini memiliki dua peran utama, yaitu **Pengendara** dan **Pengelola**. Pengendara dapat mengelola data kendaraan, mencari lokasi parkir, melakukan reservasi, serta melihat riwayat parkir dan pembayaran. Sementara itu, pengelola dapat mengelola lokasi parkir, slot, tarif, dan memantau reservasi yang masuk.

## 2. Latar Belakang

Mencari tempat parkir yang sesuai dengan kebutuhan kendaraan dan lokasi tujuan dapat menjadi kendala bagi pengguna, terutama ketika informasi ketersediaan slot, tarif, dan fasilitas belum diketahui sebelum tiba di lokasi.

Pengguna juga berisiko datang ke tempat parkir yang slotnya sudah penuh atau tidak sesuai dengan jenis kendaraannya. Di sisi lain, pengelola parkir membutuhkan sarana untuk mengelola informasi lokasi, slot, tarif, dan reservasi secara lebih terstruktur.

Oleh karena itu, ParkirTemu dikembangkan sebagai aplikasi yang menghubungkan pengendara dengan pengelola parkir. Melalui aplikasi ini, pengguna dapat mencari lokasi parkir dan melakukan reservasi berdasarkan informasi yang tersedia, sedangkan pengelola dapat mengatur data parkir melalui dashboard.

## 3. Fitur Utama

### A. Registrasi dan Login
Pengguna dapat membuat akun dan masuk ke aplikasi. Sistem membedakan hak akses berdasarkan peran, yaitu Pengendara dan Pengelola. Autentikasi API menggunakan JSON Web Token (JWT).

### B. Pencarian Lokasi Parkir
Pengguna dapat mencari lokasi parkir berdasarkan informasi yang tersedia, seperti kota, kata kunci lokasi, kategori lokasi, dan jenis kendaraan. Lokasi parkir juga ditampilkan melalui peta menggunakan Leaflet.

### C. Informasi Lokasi Parkir
Pengguna dapat melihat detail lokasi parkir, meliputi:
- Nama dan alamat lokasi.
- Jam operasional.
- Fasilitas yang tersedia.
- Jenis kendaraan yang dilayani.
- Tarif parkir yang sedang berlaku.
- Informasi slot parkir.

### D. Pengelolaan Kendaraan
Pengendara dapat menambahkan dan menghapus data kendaraan yang akan digunakan untuk reservasi. Data kendaraan mencakup jenis kendaraan dan informasi kendaraan seperti nomor polisi, merek, serta warna.

### E. Reservasi Parkir
Pengendara dapat membuat reservasi dengan memilih kendaraan, lokasi/slot parkir, tarif, serta waktu mulai dan selesai. Sistem melakukan validasi terhadap slot, jenis kendaraan, tarif, dan bentrok waktu reservasi.

### F. Pembayaran
Pengguna dapat memproses pembayaran reservasi melalui metode pembayaran yang tersedia pada sistem, seperti tunai, QRIS, virtual account, dan e-wallet sesuai data metode pembayaran yang aktif.

### G. Check-in dan Check-out
Pengendara dapat melakukan check-in ketika mulai menggunakan tempat parkir dan check-out ketika selesai. Proses check-out mencatat waktu keluar serta menghitung durasi dan biaya akhir parkir.

### H. Dashboard Pengelola
Pengelola dapat mengelola lokasi parkir, menambahkan slot, mengubah status slot, menerapkan tarif baru, serta melihat reservasi pada lokasi yang dikelolanya.

### I. Riwayat Reservasi dan Parkir
Pengguna dapat melihat detail dan riwayat reservasi. Sistem juga menyimpan riwayat sesi parkir serta log perubahan status reservasi.

## 4. Keunggulan Aplikasi

ParkirTemu menggabungkan pencarian lokasi parkir dengan proses reservasi dan pengelolaan parkir dalam satu aplikasi.

Beberapa hal yang menjadi fokus ParkirTemu:
- Informasi lokasi parkir dan slot berdasarkan data yang tersimpan di database.
- Pencarian lokasi dengan bantuan peta.
- Reservasi berdasarkan jenis kendaraan, slot, tarif, dan rentang waktu.
- Validasi bentrok waktu agar slot tidak dipesan untuk reservasi yang saling bertabrakan.
- Pemisahan akses antara Pengendara dan Pengelola.
- Pencatatan status reservasi dan riwayat parkir melalui database.

Informasi ketersediaan slot yang ditampilkan merupakan informasi berdasarkan status slot pada saat data diambil. Ketersediaan tersebut bukan jaminan bahwa slot akan bebas bentrok untuk seluruh rentang waktu yang dipilih; proses reservasi tetap menjalankan validasi di backend/database.

## 5. Teknologi yang Digunakan

| Bagian | Teknologi |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Routing Frontend | React Router |
| Peta Lokasi | Leaflet dan React Leaflet |
| Backend | Node.js |
| Backend Framework | Express.js |
| Database | Oracle Database (XE 12c atau lebih baru) |
| Database Driver | node-oracledb |
| Autentikasi | JSON Web Token (JWT) |
| Password Hashing | bcryptjs |
| API | REST API |
| Pengujian API | Postman |
| Version Control | Git dan GitHub |

## 6. Struktur Folder Project

```text
UAS_Basdat2/
│
├── api/
│   └── index.js
│
├── backend/
│   ├── api/
│   │   └── index.js
│   ├── postman/
│   │   └── ParkirTemu_API.postman_collection.json
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   └── errorHandler.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── kendaraanRoutes.js
│   │   │   ├── lokasiRoutes.js
│   │   │   ├── pembayaranRoutes.js
│   │   │   ├── pengelolaRoutes.js
│   │   │   └── reservasiRoutes.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   ├── API_DOCS.md
│   └── package.json
│
├── database/
│   ├── 01_schema.sql
│   ├── 02_views_triggers_procs.sql
│   ├── 03_seed.sql
│   ├── 04_uji_coba.sql
│   └── 05_explain_plan_index.sql
│
├── docs/
│   └── ERD_ParkirTemu.png
│
├── public/
├── src/
│   ├── api/
│   │   └── client.js
│   ├── assets/
│   ├── components/
│   ├── data/
│   ├── pages/
│   ├── App.jsx
│   ├── App.css
│   └── index.css
│
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

## 7. Database

ParkirTemu menggunakan **Oracle Database XE 12c atau lebih baru** sebagai sistem manajemen basis data. Database digunakan untuk menyimpan data pengguna, pengelola, kendaraan, lokasi parkir, slot, tarif, reservasi, pembayaran, dan riwayat parkir.

### Tabel Database

Berdasarkan file `database/01_schema.sql`, database memiliki tabel-tabel utama berikut:

1. `PENGGUNA` — menyimpan data akun pengguna.
2. `PENGELOLA` — menyimpan data usaha/pengelola parkir.
3. `JENIS_KENDARAAN` — menyimpan jenis kendaraan.
4. `KENDARAAN` — menyimpan kendaraan milik pengguna.
5. `KATEGORI_LOKASI` — menyimpan kategori lokasi parkir.
6. `LOKASI_PARKIR` — menyimpan informasi lokasi parkir.
7. `JAM_OPERASIONAL` — menyimpan jadwal operasional lokasi.
8. `FASILITAS` — menyimpan daftar fasilitas.
9. `LOKASI_FASILITAS` — menghubungkan lokasi dengan fasilitas.
10. `TARIF` — menyimpan tarif parkir berdasarkan lokasi dan jenis kendaraan.
11. `SLOT_PARKIR` — menyimpan data slot parkir.
12. `RESERVASI` — menyimpan transaksi reservasi parkir.
13. `METODE_PEMBAYARAN` — menyimpan metode pembayaran.
14. `PEMBAYARAN` — menyimpan data pembayaran reservasi.
15. `RIWAYAT_PARKIR` — menyimpan sesi atau riwayat penggunaan parkir.
16. `LOG_STATUS_RESERVASI` — mencatat perubahan status reservasi.

### Implementasi Database

Beberapa fitur database yang digunakan dalam project ini:

- **Table:** menyimpan data utama aplikasi.
- **Primary Key dan Foreign Key:** mengatur identitas serta hubungan antar tabel.
- **Constraint:** membantu menjaga konsistensi dan validitas data.
- **Index:** membantu proses pencarian dan meningkatkan efisiensi query pada kolom tertentu.
- **View:** `V_LOKASI_TERSEDIA` menyajikan informasi lokasi, jenis kendaraan, jumlah slot, dan tarif aktif.
- **Trigger:** `TRG_LOG_RESERVASI` mencatat perubahan status reservasi dan memperbarui status slot sesuai aturan yang diterapkan.
- **Stored Procedure:** `SP_BUAT_RESERVASI` menangani pembuatan reservasi beserta validasi slot, jenis kendaraan, tarif, dan bentrok waktu.
- **Transaction:** digunakan untuk mengelola beberapa operasi database sebagai satu kesatuan proses.

### File SQL

File SQL disusun berdasarkan urutan implementasi berikut:

| File | Fungsi |
|---|---|
| `01_schema.sql` | Membuat tabel, constraint, dan index awal. |
| `02_views_triggers_procs.sql` | Membuat view, trigger, dan stored procedure. |
| `03_seed.sql` | Memasukkan data awal/dummy untuk pengujian. |
| `04_uji_coba.sql` | Menjalankan pengujian integrasi dasar database. |
| `05_explain_plan_index.sql` | Membandingkan rencana eksekusi query sebelum dan sesudah penggunaan index. |

## 8. Arsitektur Sistem

Secara umum, sistem ParkirTemu terdiri dari tiga bagian utama:

1. **Frontend:** aplikasi berbasis React.js yang digunakan oleh Pengendara dan Pengelola untuk mengakses fitur ParkirTemu.
2. **Backend:** REST API berbasis Node.js dan Express.js yang menangani autentikasi, validasi, logika aplikasi, serta komunikasi dengan database.
3. **Database:** Oracle Database yang menyimpan dan mengelola seluruh data aplikasi.

Frontend mengirimkan permintaan ke backend melalui REST API. Backend memproses permintaan, menjalankan query atau prosedur database menggunakan `node-oracledb`, kemudian mengirimkan hasilnya kembali ke frontend.

Autentikasi menggunakan JWT. Endpoint yang membutuhkan autentikasi menerima token melalui header `Authorization: Bearer <token>`, sedangkan endpoint pengelolaan tertentu membatasi akses berdasarkan peran pengguna.

## 9. Diagram dan Dokumentasi

Dokumentasi project tersedia di dalam folder `docs` dan `backend`.

### A. Entity Relationship Diagram (ERD)

ERD menggambarkan struktur tabel database ParkirTemu, termasuk hubungan antar tabel yang digunakan dalam sistem.

![ERD ParkirTemu](docs/ERD_ParkirTemu.png)

### B. Dokumentasi REST API

Dokumentasi endpoint backend tersedia pada file `backend/API_DOCS.md`.

Beberapa kelompok endpoint yang tersedia:

| Kelompok | Fungsi |
|---|---|
| `/api/health` | Memeriksa status backend dan koneksi database. |
| `/api/auth` | Registrasi, login, dan profil pengguna. |
| `/api/lokasi` | Pencarian dan detail lokasi parkir serta slot. |
| `/api/kendaraan` | Pengelolaan kendaraan pengguna. |
| `/api/reservasi` | Reservasi, riwayat, pembatalan, check-in, dan check-out. |
| `/api/pembayaran` | Metode dan proses pembayaran. |
| `/api/pengelola` | Pengelolaan lokasi, slot, tarif, dan reservasi oleh pengelola. |

### C. Pengujian API

Pengujian API dapat dilakukan menggunakan Postman. File koleksi Postman tersedia pada:

`backend/postman/ParkirTemu_API.postman_collection.json`

## 10. Prasyarat Instalasi

Sebelum menjalankan aplikasi, pastikan perangkat sudah memiliki:

- Node.js dan npm.
- Oracle Database XE 12c atau lebih baru, atau database Oracle yang dapat diakses.
- Git (jika ingin melakukan clone repository).
- Postman (opsional, untuk pengujian API).
- Browser modern.

## 11. Cara Instalasi dan Menjalankan Aplikasi

### A. Clone Repository

```bash
git clone [URL_REPOSITORY_GITHUB]
```

Masuk ke folder project:

```bash
cd UAS_Basdat2
```

### B. Menyiapkan Database

1. Pastikan layanan Oracle Database sudah berjalan.
2. Buat schema/user database untuk ParkirTemu dan berikan hak akses yang diperlukan.
3. Hubungkan SQL Developer atau aplikasi pengelola database lain ke schema tersebut.
4. Jalankan file SQL secara berurutan:

```text
database/01_schema.sql
database/02_views_triggers_procs.sql
database/03_seed.sql
```

5. File `04_uji_coba.sql` dapat dijalankan untuk pengujian integrasi database.
6. File `05_explain_plan_index.sql` dapat digunakan untuk melihat analisis execution plan index.

**Catatan:** `03_seed.sql` berisi data dummy untuk keperluan pengujian. Sesuaikan atau jangan jalankan data tersebut jika menggunakan database yang sudah berisi data penting.

### C. Menjalankan Backend

Buka terminal dan masuk ke folder backend:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Buat file `.env` berdasarkan `.env.example`:

```env
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

DB_USER=parkirtemu
DB_PASSWORD=password_database_kamu
DB_CONNECT_STRING=localhost:1521/XEPDB1
DB_POOL_MIN=2
DB_POOL_MAX=10
DB_POOL_INCREMENT=1

JWT_SECRET=ganti_dengan_secret_key_acak_yang_panjang
JWT_EXPIRES_IN=1d
```

Sesuaikan `DB_USER`, `DB_PASSWORD`, dan `DB_CONNECT_STRING` dengan konfigurasi Oracle Database pada perangkat masing-masing.

Jalankan backend dalam mode pengembangan:

```bash
npm run dev
```

Backend secara default berjalan pada:

```text
http://localhost:5000
```

Endpoint untuk memeriksa status backend dan koneksi database:

```text
http://localhost:5000/api/health
```

### D. Menjalankan Frontend

Buka terminal baru dari folder utama project, kemudian install dependencies:

```bash
npm install
```

Jalankan frontend:

```bash
npm run dev
```

Vite biasanya menjalankan frontend pada:

```text
http://localhost:5173
```

Jika backend berjalan pada alamat selain alamat default, sesuaikan URL API melalui environment variable frontend `VITE_API_URL` sesuai konfigurasi aplikasi.

**Catatan:** Backend dan frontend perlu dijalankan secara bersamaan. Pastikan database Oracle dapat diakses oleh backend agar fitur yang membutuhkan data database dapat digunakan.

## 12. Environment Variables

Backend menggunakan environment variables yang disimpan dalam file `.env` di folder `backend`.

| Variabel | Keterangan |
|---|---|
| `PORT` | Port untuk menjalankan backend. |
| `NODE_ENV` | Lingkungan aplikasi, misalnya `development`. |
| `CORS_ORIGIN` | Alamat frontend yang diizinkan mengakses backend. |
| `DB_USER` | Username schema Oracle. |
| `DB_PASSWORD` | Password schema Oracle. |
| `DB_CONNECT_STRING` | Alamat koneksi Oracle Database. |
| `DB_POOL_MIN` | Jumlah minimum koneksi dalam connection pool. |
| `DB_POOL_MAX` | Jumlah maksimum koneksi dalam connection pool. |
| `DB_POOL_INCREMENT` | Penambahan koneksi saat pool membutuhkan koneksi baru. |
| `JWT_SECRET` | Secret key untuk menandatangani token JWT. |
| `JWT_EXPIRES_IN` | Masa berlaku token JWT. |
| `DB_WALLET_PEM` | Opsional, konfigurasi wallet untuk Oracle Cloud Autonomous Database. |
| `DB_WALLET_PASSWORD` | Opsional, password wallet jika diperlukan. |

File `.env` berisi konfigurasi pribadi dan tidak boleh diunggah ke repository publik. Gunakan `.env.example` sebagai acuan konfigurasi.

Untuk frontend, `VITE_API_URL` dapat digunakan untuk menentukan base URL API. Jika tidak diatur, aplikasi menggunakan `http://localhost:5000/api` pada mode pengembangan.

## 13. Pengujian Aplikasi

Pengujian dilakukan untuk memastikan fitur aplikasi dan proses database berjalan sesuai kebutuhan.

Beberapa proses yang dapat diuji meliputi:

- Registrasi dan login Pengendara maupun Pengelola.
- Pengambilan profil pengguna yang sedang login.
- Pencarian lokasi dan pengambilan detail lokasi parkir.
- Pengambilan informasi slot dan tarif.
- Penambahan serta penghapusan kendaraan.
- Pembuatan dan pembatalan reservasi.
- Validasi jenis kendaraan dan ketersediaan slot.
- Validasi bentrok waktu reservasi.
- Proses pembayaran dan konfirmasi reservasi.
- Check-in dan check-out parkir.
- Pengelolaan lokasi, slot, dan tarif oleh Pengelola.
- Pencatatan log perubahan status reservasi.

Pengujian endpoint dapat dilakukan menggunakan Postman dengan koleksi yang tersedia pada folder `backend/postman`. Pengujian database dapat dilakukan menggunakan script pada folder `database`.

## 14. Tantangan dan Pembelajaran

Dalam proses pengembangan ParkirTemu, beberapa hal yang dipelajari antara lain:

- Mengembangkan frontend menggunakan React.js dan Vite.
- Membuat REST API menggunakan Node.js dan Express.js.
- Menghubungkan backend dengan Oracle Database menggunakan `node-oracledb`.
- Merancang tabel dan relasi menggunakan Primary Key serta Foreign Key.
- Mengimplementasikan view, trigger, stored procedure, dan index.
- Mengelola transaksi reservasi dan pembayaran.
- Menerapkan autentikasi JWT dan pembatasan akses berdasarkan peran.
- Mengintegrasikan peta lokasi menggunakan Leaflet.
- Melakukan pengujian API dan database.
- Mengelola project menggunakan Git dan GitHub.

## 15. Penggunaan AI

Dalam proses pengerjaan project ParkirTemu, kami menggunakan [nama tools AI yang digunakan] sebagai alat bantu untuk:

- Membantu memahami konsep dan kode program.
- Membantu mencari penyebab serta solusi ketika terjadi error.
- Memberikan saran dalam proses pengembangan aplikasi.
- Membantu menyusun dan merapikan dokumentasi project.

Penggunaan AI hanya sebagai alat bantu. Setiap hasil yang diberikan tetap diperiksa, dipahami, dan disesuaikan kembali dengan kebutuhan project.

> Silakan sesuaikan bagian ini dengan penggunaan AI yang benar-benar dilakukan oleh kelompok.

## 16. Live Demo

Saat ini aplikasi dijalankan secara lokal untuk keperluan pengembangan dan pengujian.
**Live Demo:** https://github.com/khishal/UAS_Basdat2

---

**ParkirTemu — Temukan dan reservasi tempat parkir dengan lebih mudah.**
