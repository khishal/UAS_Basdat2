-- 03_seed.sql | Data dummy ParkirTemu | Oracle XE 12c+
-- Jalankan setelah 01_schema.sql dan 02_views_triggers_procs.sql.
-- Lokasi dan koordinat di bawah adalah titik simulasi/demo di Banda Aceh,
-- bukan klaim fasilitas parkir nyata. Password hash hanya placeholder.

INSERT INTO PENGGUNA (nama_lengkap,email,no_telepon,password_hash,peran,status_akun)
VALUES ('Pengelola Demo','pengelola.demo@parkirtemu.test','081200000001','HASH_DUMMY_GANTI_DI_BACKEND','PENGELOLA','AKTIF');
INSERT INTO PENGGUNA (nama_lengkap,email,no_telepon,password_hash,peran,status_akun)
VALUES ('Andi Pengendara','andi.demo@parkirtemu.test','081200000002','HASH_DUMMY_GANTI_DI_BACKEND','PENGENDARA','AKTIF');
INSERT INTO PENGGUNA (nama_lengkap,email,no_telepon,password_hash,peran,status_akun)
VALUES ('Siti Pengendara','siti.demo@parkirtemu.test','081200000003','HASH_DUMMY_GANTI_DI_BACKEND','PENGENDARA','AKTIF');

INSERT INTO PENGELOLA (pengguna_id,nama_usaha,alamat_usaha,no_telepon_usaha,status_verifikasi)
SELECT pengguna_id,'ParkirTemu Demo Banda Aceh','Banda Aceh, Aceh','081200000001','TERVERIFIKASI'
FROM PENGGUNA WHERE email='pengelola.demo@parkirtemu.test';

INSERT INTO JENIS_KENDARAAN (nama_jenis,keterangan) VALUES ('Motor','Kendaraan roda dua');
INSERT INTO JENIS_KENDARAAN (nama_jenis,keterangan) VALUES ('Mobil','Kendaraan roda empat');

INSERT INTO KENDARAAN (pengguna_id,jenis_kendaraan_id,plat_nomor,merek,warna)
SELECT u.pengguna_id,j.jenis_kendaraan_id,'BL 1234 AA','Honda Vario','Hitam'
FROM PENGGUNA u CROSS JOIN JENIS_KENDARAAN j
WHERE u.email='andi.demo@parkirtemu.test' AND j.nama_jenis='Motor';
INSERT INTO KENDARAAN (pengguna_id,jenis_kendaraan_id,plat_nomor,merek,warna)
SELECT u.pengguna_id,j.jenis_kendaraan_id,'BL 5678 AB','Toyota Avanza','Putih'
FROM PENGGUNA u CROSS JOIN JENIS_KENDARAAN j
WHERE u.email='andi.demo@parkirtemu.test' AND j.nama_jenis='Mobil';
INSERT INTO KENDARAAN (pengguna_id,jenis_kendaraan_id,plat_nomor,merek,warna)
SELECT u.pengguna_id,j.jenis_kendaraan_id,'BL 2468 AC','Yamaha NMAX','Biru'
FROM PENGGUNA u CROSS JOIN JENIS_KENDARAAN j
WHERE u.email='siti.demo@parkirtemu.test' AND j.nama_jenis='Motor';

INSERT INTO KATEGORI_LOKASI (nama_kategori) VALUES ('Pusat Perbelanjaan');
INSERT INTO KATEGORI_LOKASI (nama_kategori) VALUES ('Area Publik');
INSERT INTO KATEGORI_LOKASI (nama_kategori) VALUES ('Perkantoran');

-- Titik koordinat contoh untuk pengujian marker Leaflet.
INSERT INTO LOKASI_PARKIR
(pengelola_id,kategori_id,nama_lokasi,alamat,kota,latitude,longitude,deskripsi,status_lokasi)
SELECT p.pengelola_id,k.kategori_id,'Parkir Demo Baiturrahman','Area simulasi sekitar Masjid Raya Baiturrahman','Banda Aceh',5.5537,95.3174,'Lokasi dummy untuk pengujian ParkirTemu','AKTIF'
FROM PENGELOLA p CROSS JOIN KATEGORI_LOKASI k
WHERE p.nama_usaha='ParkirTemu Demo Banda Aceh' AND k.nama_kategori='Area Publik';
INSERT INTO LOKASI_PARKIR
(pengelola_id,kategori_id,nama_lokasi,alamat,kota,latitude,longitude,deskripsi,status_lokasi)
SELECT p.pengelola_id,k.kategori_id,'Parkir Demo Peunayong','Area simulasi Peunayong','Banda Aceh',5.5578,95.3170,'Lokasi dummy untuk pengujian ParkirTemu','AKTIF'
FROM PENGELOLA p CROSS JOIN KATEGORI_LOKASI k
WHERE p.nama_usaha='ParkirTemu Demo Banda Aceh' AND k.nama_kategori='Pusat Perbelanjaan';
INSERT INTO LOKASI_PARKIR
(pengelola_id,kategori_id,nama_lokasi,alamat,kota,latitude,longitude,deskripsi,status_lokasi)
SELECT p.pengelola_id,k.kategori_id,'Parkir Demo Ulee Kareng','Area simulasi Ulee Kareng','Banda Aceh',5.5355,95.3470,'Lokasi dummy untuk pengujian ParkirTemu','AKTIF'
FROM PENGELOLA p CROSS JOIN KATEGORI_LOKASI k
WHERE p.nama_usaha='ParkirTemu Demo Banda Aceh' AND k.nama_kategori='Perkantoran';

-- Jam operasional 7 hari per lokasi; 1=Senin sampai 7=Minggu.
INSERT INTO JAM_OPERASIONAL (lokasi_id,hari,jam_buka,jam_tutup)
SELECT l.lokasi_id,d.hari,'08:00','22:00'
FROM LOKASI_PARKIR l
CROSS JOIN (SELECT 1 hari FROM dual UNION ALL SELECT 2 FROM dual UNION ALL SELECT 3 FROM dual
UNION ALL SELECT 4 FROM dual UNION ALL SELECT 5 FROM dual UNION ALL SELECT 6 FROM dual UNION ALL SELECT 7 FROM dual) d;

INSERT INTO FASILITAS (nama_fasilitas) VALUES ('CCTV');
INSERT INTO FASILITAS (nama_fasilitas) VALUES ('Petugas Parkir');
INSERT INTO FASILITAS (nama_fasilitas) VALUES ('Atap/Peneduh');
INSERT INTO FASILITAS (nama_fasilitas) VALUES ('Penerangan');
INSERT INTO FASILITAS (nama_fasilitas) VALUES ('Akses 24 Jam');

INSERT INTO LOKASI_FASILITAS (lokasi_id,fasilitas_id)
SELECT l.lokasi_id,f.fasilitas_id FROM LOKASI_PARKIR l CROSS JOIN FASILITAS f
WHERE l.nama_lokasi='Parkir Demo Baiturrahman' AND f.nama_fasilitas IN ('CCTV','Petugas Parkir','Penerangan');
INSERT INTO LOKASI_FASILITAS (lokasi_id,fasilitas_id)
SELECT l.lokasi_id,f.fasilitas_id FROM LOKASI_PARKIR l CROSS JOIN FASILITAS f
WHERE l.nama_lokasi='Parkir Demo Peunayong' AND f.nama_fasilitas IN ('CCTV','Atap/Peneduh','Penerangan');
INSERT INTO LOKASI_FASILITAS (lokasi_id,fasilitas_id)
SELECT l.lokasi_id,f.fasilitas_id FROM LOKASI_PARKIR l CROSS JOIN FASILITAS f
WHERE l.nama_lokasi='Parkir Demo Ulee Kareng' AND f.nama_fasilitas IN ('Petugas Parkir','Penerangan','Akses 24 Jam');

-- Tarif motor dan mobil pada setiap lokasi, sudah berlaku sejak kemarin.
INSERT INTO TARIF (lokasi_id,jenis_kendaraan_id,tarif_per_jam,tarif_maks_harian,biaya_reservasi,berlaku_mulai,berlaku_sampai)
SELECT l.lokasi_id,j.jenis_kendaraan_id,
CASE j.nama_jenis WHEN 'Motor' THEN 2000 ELSE 5000 END,
CASE j.nama_jenis WHEN 'Motor' THEN 15000 ELSE 40000 END,
CASE j.nama_jenis WHEN 'Motor' THEN 1000 ELSE 2000 END,
SYSTIMESTAMP-INTERVAL '1' DAY,NULL
FROM LOKASI_PARKIR l CROSS JOIN JENIS_KENDARAAN j;

-- 4 slot per lokasi: 2 motor dan 2 mobil.
INSERT INTO SLOT_PARKIR (lokasi_id,jenis_kendaraan_id,kode_slot,area_lantai,status_slot)
SELECT l.lokasi_id,j.jenis_kendaraan_id,
CASE j.nama_jenis WHEN 'Motor' THEN 'M-'||n.nomor ELSE 'C-'||n.nomor END,
'Area A','TERSEDIA'
FROM LOKASI_PARKIR l CROSS JOIN JENIS_KENDARAAN j
CROSS JOIN (SELECT 1 nomor FROM dual UNION ALL SELECT 2 FROM dual) n;

INSERT INTO METODE_PEMBAYARAN (nama_metode,tipe_metode,aktif) VALUES ('Tunai','TUNAI',1);
INSERT INTO METODE_PEMBAYARAN (nama_metode,tipe_metode,aktif) VALUES ('QRIS','QRIS',1);
INSERT INTO METODE_PEMBAYARAN (nama_metode,tipe_metode,aktif) VALUES ('Transfer Virtual Account','VIRTUAL_ACCOUNT',1);
INSERT INTO METODE_PEMBAYARAN (nama_metode,tipe_metode,aktif) VALUES ('E-Wallet','E_WALLET',1);

COMMIT;

-- Ringkasan jumlah data.
SELECT 'PENGGUNA' tabel,COUNT(*) jumlah FROM PENGGUNA
UNION ALL SELECT 'PENGELOLA',COUNT(*) FROM PENGELOLA
UNION ALL SELECT 'KENDARAAN',COUNT(*) FROM KENDARAAN
UNION ALL SELECT 'LOKASI_PARKIR',COUNT(*) FROM LOKASI_PARKIR
UNION ALL SELECT 'JAM_OPERASIONAL',COUNT(*) FROM JAM_OPERASIONAL
UNION ALL SELECT 'FASILITAS',COUNT(*) FROM FASILITAS
UNION ALL SELECT 'LOKASI_FASILITAS',COUNT(*) FROM LOKASI_FASILITAS
UNION ALL SELECT 'TARIF',COUNT(*) FROM TARIF
UNION ALL SELECT 'SLOT_PARKIR',COUNT(*) FROM SLOT_PARKIR
UNION ALL SELECT 'METODE_PEMBAYARAN',COUNT(*) FROM METODE_PEMBAYARAN;