import { Router } from 'express';
import { executeQuery, withTransaction, oracledb } from '../config/db.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate, authorize('PENGELOLA', 'ADMIN'));

/**
 * Helper untuk mengambil pengelola_id dari pengguna_id yang sedang login.
 */
async function getPengelolaId(penggunaId) {
  const res = await executeQuery(
    `SELECT pengelola_id FROM PENGELOLA WHERE pengguna_id = :penggunaId`,
    { penggunaId }
  );
  if (res.rows.length === 0) {
    throw new AppError('Profil pengelola tidak ditemukan.', 404);
  }
  return res.rows[0].PENGELOLA_ID;
}

/**
 * Helper memastikan lokasi parkir dimiliki oleh pengelola (kecuali ADMIN).
 */
async function assertLokasiOwnership(lokasiId, user) {
  if (user.peran === 'ADMIN') return;
  const pengelolaId = await getPengelolaId(user.penggunaId);
  const res = await executeQuery(
    `SELECT lokasi_id FROM LOKASI_PARKIR WHERE lokasi_id = :lokasiId AND pengelola_id = :pengelolaId`,
    { lokasiId, pengelolaId }
  );
  if (res.rows.length === 0) {
    throw new AppError('Lokasi parkir tidak ditemukan atau bukan milik Anda.', 403);
  }
}

/**
 * GET /api/pengelola/lokasi
 * Mengambil daftar lokasi parkir yang dikelola oleh pengelola yang sedang login.
 */
router.get('/lokasi', async (req, res, next) => {
  try {
    let result;
    if (req.user.peran === 'ADMIN') {
      result = await executeQuery(
        `SELECT lp.*, kl.nama_kategori, pg.nama_usaha,
                (SELECT COUNT(*) FROM SLOT_PARKIR sp WHERE sp.lokasi_id = lp.lokasi_id AND sp.status_slot <> 'NONAKTIF') AS total_slot,
                (SELECT COUNT(*) FROM SLOT_PARKIR sp WHERE sp.lokasi_id = lp.lokasi_id AND sp.status_slot = 'TERSEDIA') AS slot_tersedia
           FROM LOKASI_PARKIR lp
           JOIN KATEGORI_LOKASI kl ON kl.kategori_id = lp.kategori_id
           JOIN PENGELOLA pg ON pg.pengelola_id = lp.pengelola_id
          ORDER BY lp.lokasi_id DESC`
      );
    } else {
      const pengelolaId = await getPengelolaId(req.user.penggunaId);
      result = await executeQuery(
        `SELECT lp.*, kl.nama_kategori,
                (SELECT COUNT(*) FROM SLOT_PARKIR sp WHERE sp.lokasi_id = lp.lokasi_id AND sp.status_slot <> 'NONAKTIF') AS total_slot,
                (SELECT COUNT(*) FROM SLOT_PARKIR sp WHERE sp.lokasi_id = lp.lokasi_id AND sp.status_slot = 'TERSEDIA') AS slot_tersedia
           FROM LOKASI_PARKIR lp
           JOIN KATEGORI_LOKASI kl ON kl.kategori_id = lp.kategori_id
          WHERE lp.pengelola_id = :pengelolaId
          ORDER BY lp.lokasi_id DESC`,
        { pengelolaId }
      );
    }

    return res.status(200).json({ success: true, data: result.rows });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/pengelola/lokasi
 * Menambahkan lokasi parkir baru.
 */
router.post('/lokasi', async (req, res, next) => {
  try {
    const {
      kategori_id,
      nama_lokasi,
      alamat,
      kota,
      latitude,
      longitude,
      deskripsi = null,
    } = req.body;

    if (
      !kategori_id ||
      !nama_lokasi ||
      !alamat ||
      !kota ||
      latitude === undefined ||
      longitude === undefined
    ) {
      throw new AppError(
        'kategori_id, nama_lokasi, alamat, kota, latitude, dan longitude wajib diisi.',
        400
      );
    }

    const pengelolaId = await getPengelolaId(req.user.penggunaId);

    const result = await executeQuery(
      `INSERT INTO LOKASI_PARKIR (
         pengelola_id, kategori_id, nama_lokasi, alamat, kota, latitude, longitude, deskripsi
       ) VALUES (
         :pengelolaId, :kategoriId, :namaLokasi, :alamat, :kota, :latitude, :longitude, :deskripsi
       )
       RETURNING lokasi_id INTO :lokasiId`,
      {
        pengelolaId,
        kategoriId: Number(kategori_id),
        namaLokasi: nama_lokasi.trim(),
        alamat: alamat.trim(),
        kota: kota.trim(),
        latitude: Number(latitude),
        longitude: Number(longitude),
        deskripsi,
        lokasiId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
      }
    );

    return res.status(201).json({
      success: true,
      message: 'Lokasi parkir berhasil ditambahkan.',
      data: {
        lokasi_id: result.outBinds.lokasiId[0],
        nama_lokasi: nama_lokasi.trim(),
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/pengelola/lokasi/:lokasiId/slot
 * Menambahkan slot parkir baru ke lokasi tertentu.
 */
router.post('/lokasi/:lokasiId/slot', async (req, res, next) => {
  try {
    const lokasiId = Number(req.params.lokasiId);
    const { jenis_kendaraan_id, kode_slot, area_lantai = null } = req.body;

    if (Number.isNaN(lokasiId) || !jenis_kendaraan_id || !kode_slot) {
      throw new AppError(
        'lokasiId, jenis_kendaraan_id, dan kode_slot wajib diisi.',
        400
      );
    }

    await assertLokasiOwnership(lokasiId, req.user);

    const result = await executeQuery(
      `INSERT INTO SLOT_PARKIR (lokasi_id, jenis_kendaraan_id, kode_slot, area_lantai)
       VALUES (:lokasiId, :jenisKendaraanId, :kodeSlot, :areaLantai)
       RETURNING slot_id INTO :slotId`,
      {
        lokasiId,
        jenisKendaraanId: Number(jenis_kendaraan_id),
        kodeSlot: kode_slot.trim().toUpperCase(),
        areaLantai: area_lantai,
        slotId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
      }
    );

    return res.status(201).json({
      success: true,
      message: 'Slot parkir berhasil ditambahkan.',
      data: {
        slot_id: result.outBinds.slotId[0],
        lokasi_id: lokasiId,
        kode_slot: kode_slot.trim().toUpperCase(),
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/pengelola/slot/:slotId
 * Memperbarui status slot parkir (TERSEDIA, NONAKTIF, dll).
 */
router.patch('/slot/:slotId', async (req, res, next) => {
  try {
    const slotId = Number(req.params.slotId);
    const { status_slot } = req.body;

    if (Number.isNaN(slotId) || !status_slot) {
      throw new AppError('slotId dan status_slot wajib diisi.', 400);
    }

    const normalizedStatus = String(status_slot).trim().toUpperCase();
    if (!['TERSEDIA', 'TERPESAN', 'TERISI', 'NONAKTIF'].includes(normalizedStatus)) {
      throw new AppError('status_slot tidak valid.', 400);
    }

    const slotRes = await executeQuery(
      `SELECT lokasi_id FROM SLOT_PARKIR WHERE slot_id = :slotId`,
      { slotId }
    );
    if (slotRes.rows.length === 0) {
      throw new AppError('Slot parkir tidak ditemukan.', 404);
    }

    await assertLokasiOwnership(slotRes.rows[0].LOKASI_ID, req.user);

    await executeQuery(
      `UPDATE SLOT_PARKIR SET status_slot = :statusSlot WHERE slot_id = :slotId`,
      { statusSlot: normalizedStatus, slotId }
    );

    return res.status(200).json({
      success: true,
      message: `Status slot berhasil diubah menjadi ${normalizedStatus}.`,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/pengelola/lokasi/:lokasiId/tarif
 * Mengatur tarif baru untuk lokasi & jenis kendaraan (menutup periode tarif aktif sebelumnya).
 */
router.post('/lokasi/:lokasiId/tarif', async (req, res, next) => {
  try {
    const lokasiId = Number(req.params.lokasiId);
    const {
      jenis_kendaraan_id,
      tarif_per_jam,
      tarif_maks_harian = null,
      biaya_reservasi = 0,
    } = req.body;

    if (
      Number.isNaN(lokasiId) ||
      !jenis_kendaraan_id ||
      tarif_per_jam === undefined
    ) {
      throw new AppError(
        'lokasiId, jenis_kendaraan_id, dan tarif_per_jam wajib diisi.',
        400
      );
    }

    await assertLokasiOwnership(lokasiId, req.user);

    const newTarifId = await withTransaction(async (conn) => {
      // Tutup tarif aktif sebelumnya agar tetap hanya ada 1 tarif aktif per lokasi + jenis kendaraan
      await conn.execute(
        `UPDATE TARIF
            SET berlaku_sampai = SYSTIMESTAMP
          WHERE lokasi_id = :lokasiId
            AND jenis_kendaraan_id = :jenisKendaraanId
            AND (berlaku_sampai IS NULL OR berlaku_sampai > SYSTIMESTAMP)`,
        {
          lokasiId,
          jenisKendaraanId: Number(jenis_kendaraan_id),
        },
        { autoCommit: false }
      );

      const insertRes = await conn.execute(
        `INSERT INTO TARIF (
           lokasi_id, jenis_kendaraan_id, tarif_per_jam, tarif_maks_harian,
           biaya_reservasi, berlaku_mulai
         ) VALUES (
           :lokasiId, :jenisKendaraanId, :tarifPerJam, :tarifMaksHarian,
           :biayaReservasi, SYSTIMESTAMP
         )
         RETURNING tarif_id INTO :tarifId`,
        {
          lokasiId,
          jenisKendaraanId: Number(jenis_kendaraan_id),
          tarifPerJam: Number(tarif_per_jam),
          tarifMaksHarian:
            tarif_maks_harian !== null ? Number(tarif_maks_harian) : null,
          biayaReservasi: Number(biaya_reservasi),
          tarifId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
        { autoCommit: false }
      );

      return insertRes.outBinds.tarifId[0];
    });

    return res.status(201).json({
      success: true,
      message: 'Tarif baru berhasil diterapkan.',
      data: { tarif_id: newTarifId },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/pengelola/reservasi
 * Melihat semua reservasi pada lokasi milik pengelola yang sedang login.
 */
router.get('/reservasi', async (req, res, next) => {
  try {
    const pengelolaId =
      req.user.peran === 'ADMIN' ? null : await getPengelolaId(req.user.penggunaId);

    const whereClause = pengelolaId ? 'WHERE lp.pengelola_id = :pengelolaId' : '';
    const binds = pengelolaId ? { pengelolaId } : {};

    const result = await executeQuery(
      `SELECT r.reservasi_id, r.kode_reservasi, r.waktu_mulai, r.waktu_selesai,
              r.estimasi_biaya, r.biaya_reservasi, r.status_reservasi, r.dibuat_pada,
              p.nama_lengkap AS nama_pengendara, p.no_telepon,
              k.plat_nomor, jk.nama_jenis AS jenis_kendaraan,
              sp.kode_slot, lp.lokasi_id, lp.nama_lokasi
         FROM RESERVASI r
         JOIN PENGGUNA p ON p.pengguna_id = r.pengguna_id
         JOIN KENDARAAN k ON k.kendaraan_id = r.kendaraan_id
         JOIN JENIS_KENDARAAN jk ON jk.jenis_kendaraan_id = k.jenis_kendaraan_id
         JOIN SLOT_PARKIR sp ON sp.slot_id = r.slot_id
         JOIN LOKASI_PARKIR lp ON lp.lokasi_id = sp.lokasi_id
         ${whereClause}
        ORDER BY r.dibuat_pada DESC`,
      binds
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
