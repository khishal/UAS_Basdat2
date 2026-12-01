import { Router } from 'express';
import { executeQuery } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

/**
 * GET /api/lokasi/kategori
 * Mengambil daftar kategori lokasi parkir.
 */
router.get('/kategori', async (req, res, next) => {
  try {
    const result = await executeQuery(
      `SELECT kategori_id, nama_kategori
         FROM KATEGORI_LOKASI
        ORDER BY nama_kategori ASC`
    );
    return res.status(200).json({ success: true, data: result.rows });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/lokasi/jenis-kendaraan
 * Mengambil daftar jenis kendaraan yang didukung.
 */
router.get('/jenis-kendaraan', async (req, res, next) => {
  try {
    const result = await executeQuery(
      `SELECT jenis_kendaraan_id, nama_jenis, keterangan
         FROM JENIS_KENDARAAN
        ORDER BY jenis_kendaraan_id ASC`
    );
    return res.status(200).json({ success: true, data: result.rows });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/lokasi
 * Mencari lokasi parkir beserta ketersediaan slot & tarif aktif menggunakan VIEW V_LOKASI_TERSEDIA.
 * Query params opsional: kota, search, kategori_id, jenis_kendaraan_id
 */
router.get('/', async (req, res, next) => {
  try {
    const { kota, search, kategori_id, jenis_kendaraan_id } = req.query;

    const conditions = [];
    const binds = {};

    if (kota) {
      conditions.push('LOWER(v.kota) = :kota');
      binds.kota = String(kota).trim().toLowerCase();
    }

    if (search) {
      conditions.push(
        '(LOWER(v.nama_lokasi) LIKE :search OR LOWER(v.alamat) LIKE :search OR LOWER(v.kota) LIKE :search)'
      );
      binds.search = `%${String(search).trim().toLowerCase()}%`;
    }

    if (kategori_id) {
      conditions.push('lp.kategori_id = :kategoriId');
      binds.kategoriId = Number(kategori_id);
    }

    if (jenis_kendaraan_id) {
      conditions.push('v.jenis_kendaraan_id = :jenisKendaraanId');
      binds.jenisKendaraanId = Number(jenis_kendaraan_id);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await executeQuery(
      `SELECT v.lokasi_id, v.nama_lokasi, v.alamat, v.kota,
              v.latitude, v.longitude,
              lp.kategori_id, kl.nama_kategori,
              v.jenis_kendaraan_id, v.nama_jenis,
              v.total_slot, v.slot_tersedia,
              v.tarif_id, v.tarif_per_jam, v.tarif_maks_harian, v.biaya_reservasi
         FROM V_LOKASI_TERSEDIA v
         JOIN LOKASI_PARKIR lp ON lp.lokasi_id = v.lokasi_id
         JOIN KATEGORI_LOKASI kl ON kl.kategori_id = lp.kategori_id
         ${whereClause}
        ORDER BY v.lokasi_id ASC, v.jenis_kendaraan_id ASC`,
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

/**
 * GET /api/lokasi/:id
 * Mengambil detail lengkap lokasi parkir (info, jam operasional, fasilitas, dan tarif aktif).
 */
router.get('/:id', async (req, res, next) => {
  try {
    const lokasiId = Number(req.params.id);
    if (Number.isNaN(lokasiId)) {
      throw new AppError('ID lokasi tidak valid.', 400);
    }

    const lokasiRes = await executeQuery(
      `SELECT lp.lokasi_id, lp.nama_lokasi, lp.alamat, lp.kota,
              lp.latitude, lp.longitude, lp.deskripsi, lp.status_lokasi,
              kl.kategori_id, kl.nama_kategori,
              pg.pengelola_id, pg.nama_usaha, pg.no_telepon_usaha
         FROM LOKASI_PARKIR lp
         JOIN KATEGORI_LOKASI kl ON kl.kategori_id = lp.kategori_id
         JOIN PENGELOLA pg ON pg.pengelola_id = lp.pengelola_id
        WHERE lp.lokasi_id = :lokasiId`,
      { lokasiId }
    );

    if (lokasiRes.rows.length === 0) {
      throw new AppError('Lokasi parkir tidak ditemukan.', 404);
    }

    const [jamRes, fasilitasRes, ketersediaanRes] = await Promise.all([
      executeQuery(
        `SELECT hari, jam_buka, jam_tutup
           FROM JAM_OPERASIONAL
          WHERE lokasi_id = :lokasiId
          ORDER BY hari ASC`,
        { lokasiId }
      ),
      executeQuery(
        `SELECT f.fasilitas_id, f.nama_fasilitas
           FROM LOKASI_FASILITAS lf
           JOIN FASILITAS f ON f.fasilitas_id = lf.fasilitas_id
          WHERE lf.lokasi_id = :lokasiId
          ORDER BY f.nama_fasilitas ASC`,
        { lokasiId }
      ),
      executeQuery(
        `SELECT jenis_kendaraan_id, nama_jenis, total_slot, slot_tersedia,
                tarif_id, tarif_per_jam, tarif_maks_harian, biaya_reservasi
           FROM V_LOKASI_TERSEDIA
          WHERE lokasi_id = :lokasiId
          ORDER BY jenis_kendaraan_id ASC`,
        { lokasiId }
      ),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...lokasiRes.rows[0],
        jam_operasional: jamRes.rows,
        fasilitas: fasilitasRes.rows,
        ketersediaan: ketersediaanRes.rows,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/lokasi/:id/slots
 * Mengambil daftar slot parkir pada lokasi tertentu.
 * Query params opsional: jenis_kendaraan_id, status_slot
 */
router.get('/:id/slots', async (req, res, next) => {
  try {
    const lokasiId = Number(req.params.id);
    if (Number.isNaN(lokasiId)) {
      throw new AppError('ID lokasi tidak valid.', 400);
    }

    const { jenis_kendaraan_id, status_slot } = req.query;
    const conditions = ['sp.lokasi_id = :lokasiId'];
    const binds = { lokasiId };

    if (jenis_kendaraan_id) {
      conditions.push('sp.jenis_kendaraan_id = :jenisKendaraanId');
      binds.jenisKendaraanId = Number(jenis_kendaraan_id);
    }

    if (status_slot) {
      conditions.push('sp.status_slot = :statusSlot');
      binds.statusSlot = String(status_slot).trim().toUpperCase();
    }

    const result = await executeQuery(
      `SELECT sp.slot_id, sp.lokasi_id, sp.kode_slot, sp.area_lantai,
              sp.status_slot, jk.jenis_kendaraan_id, jk.nama_jenis
         FROM SLOT_PARKIR sp
         JOIN JENIS_KENDARAAN jk ON jk.jenis_kendaraan_id = sp.jenis_kendaraan_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY sp.area_lantai ASC, sp.kode_slot ASC`,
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
