import { Router } from 'express';
import { executeQuery, oracledb } from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate);

/**
 * GET /api/kendaraan
 * Mengambil daftar kendaraan milik pengguna yang sedang login.
 */
router.get('/', async (req, res, next) => {
  try {
    const result = await executeQuery(
      `SELECT k.kendaraan_id, k.plat_nomor, k.merek, k.warna,
              jk.jenis_kendaraan_id, jk.nama_jenis
         FROM KENDARAAN k
         JOIN JENIS_KENDARAAN jk ON jk.jenis_kendaraan_id = k.jenis_kendaraan_id
        WHERE k.pengguna_id = :penggunaId
        ORDER BY k.kendaraan_id DESC`,
      { penggunaId: req.user.penggunaId }
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/kendaraan
 * Menambahkan kendaraan baru milik pengguna.
 */
router.post('/', async (req, res, next) => {
  try {
    const { jenis_kendaraan_id, plat_nomor, merek = null, warna = null } = req.body;

    if (!jenis_kendaraan_id || !plat_nomor) {
      throw new AppError('jenis_kendaraan_id dan plat_nomor wajib diisi.', 400);
    }

    const result = await executeQuery(
      `INSERT INTO KENDARAAN (pengguna_id, jenis_kendaraan_id, plat_nomor, merek, warna)
       VALUES (:penggunaId, :jenisKendaraanId, :platNomor, :merek, :warna)
       RETURNING kendaraan_id INTO :kendaraanId`,
      {
        penggunaId: req.user.penggunaId,
        jenisKendaraanId: Number(jenis_kendaraan_id),
        platNomor: String(plat_nomor).trim().toUpperCase(),
        merek,
        warna,
        kendaraanId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
      }
    );

    return res.status(201).json({
      success: true,
      message: 'Kendaraan berhasil ditambahkan.',
      data: {
        kendaraan_id: result.outBinds.kendaraanId[0],
        jenis_kendaraan_id: Number(jenis_kendaraan_id),
        plat_nomor: String(plat_nomor).trim().toUpperCase(),
        merek,
        warna,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/kendaraan/:id
 * Menghapus kendaraan milik pengguna yang sedang login.
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const kendaraanId = Number(req.params.id);
    if (Number.isNaN(kendaraanId)) {
      throw new AppError('ID kendaraan tidak valid.', 400);
    }

    const result = await executeQuery(
      `DELETE FROM KENDARAAN
        WHERE kendaraan_id = :kendaraanId
          AND pengguna_id = :penggunaId`,
      {
        kendaraanId,
        penggunaId: req.user.penggunaId,
      }
    );

    if (result.rowsAffected === 0) {
      throw new AppError('Kendaraan tidak ditemukan atau bukan milik Anda.', 404);
    }

    return res.status(200).json({
      success: true,
      message: 'Kendaraan berhasil dihapus.',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
