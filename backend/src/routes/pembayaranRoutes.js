import crypto from 'node:crypto';
import { Router } from 'express';
import { executeQuery, withTransaction, oracledb } from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

/**
 * GET /api/pembayaran/metode
 * Mengambil daftar metode pembayaran yang aktif.
 */
router.get('/metode', async (req, res, next) => {
  try {
    const result = await executeQuery(
      `SELECT metode_id, nama_metode, tipe_metode
         FROM METODE_PEMBAYARAN
        WHERE aktif = 1
        ORDER BY metode_id ASC`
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
 * POST /api/pembayaran
 * Memproses pembayaran reservasi secara atomik (insert PEMBAYARAN + update RESERVASI menjadi DIKONFIRMASI).
 */
router.post('/', authenticate, async (req, res, next) => {
  try {
    const {
      reservasi_id,
      metode_id,
      jenis_pembayaran = 'BIAYA_RESERVASI',
    } = req.body;

    if (!reservasi_id || !metode_id) {
      throw new AppError('reservasi_id dan metode_id wajib diisi.', 400);
    }

    const allowedJenis = ['BIAYA_RESERVASI', 'BIAYA_PARKIR'];
    const normalizedJenis = String(jenis_pembayaran).toUpperCase();
    if (!allowedJenis.includes(normalizedJenis)) {
      throw new AppError('jenis_pembayaran tidak valid.', 400);
    }

    const paymentResult = await withTransaction(async (conn) => {
      const resvCheck = await conn.execute(
        `SELECT r.pengguna_id, r.estimasi_biaya, r.biaya_reservasi, r.status_reservasi,
                pg.pengguna_id AS owner_pengguna_id
           FROM RESERVASI r
           JOIN SLOT_PARKIR sp ON sp.slot_id = r.slot_id
           JOIN LOKASI_PARKIR lp ON lp.lokasi_id = sp.lokasi_id
           JOIN PENGELOLA pg ON pg.pengelola_id = lp.pengelola_id
          WHERE r.reservasi_id = :reservasiId
            FOR UPDATE OF r.status_reservasi`,
        { reservasiId: Number(reservasi_id) },
        { autoCommit: false }
      );

      if (resvCheck.rows.length === 0) {
        throw new AppError('Reservasi tidak ditemukan.', 404);
      }

      const reservasi = resvCheck.rows[0];
      const isOwnerOrAdmin =
        req.user.peran === 'ADMIN' ||
        (req.user.peran === 'PENGELOLA' &&
          reservasi.OWNER_PENGGUNA_ID === req.user.penggunaId);
      if (reservasi.PENGGUNA_ID !== req.user.penggunaId && !isOwnerOrAdmin) {
        throw new AppError('Anda tidak berhak membayar reservasi ini.', 403);
      }

      if (normalizedJenis === 'BIAYA_RESERVASI') {
        if (reservasi.STATUS_RESERVASI !== 'MENUNGGU_PEMBAYARAN') {
          throw new AppError(
            `Reservasi tidak dalam status MENUNGGU_PEMBAYARAN (saat ini: ${reservasi.STATUS_RESERVASI}).`,
            400
          );
        }
      }

      const metodeCheck = await conn.execute(
        `SELECT metode_id
           FROM METODE_PEMBAYARAN
          WHERE metode_id = :metodeId AND aktif = 1`,
        { metodeId: Number(metode_id) },
        { autoCommit: false }
      );

      if (metodeCheck.rows.length === 0) {
        throw new AppError('Metode pembayaran tidak ditemukan atau tidak aktif.', 400);
      }

      const jumlah =
        normalizedJenis === 'BIAYA_RESERVASI'
          ? Number(reservasi.BIAYA_RESERVASI) > 0
            ? Number(reservasi.BIAYA_RESERVASI)
            : Number(reservasi.ESTIMASI_BIAYA)
          : Number(reservasi.ESTIMASI_BIAYA);

      const referensi = `PAY-${Date.now()}-${crypto
        .randomBytes(4)
        .toString('hex')
        .toUpperCase()}`;

      const insertPay = await conn.execute(
        `INSERT INTO PEMBAYARAN (
           reservasi_id, metode_id, jenis_pembayaran, jumlah,
           status_pembayaran, referensi_eksternal, dibayar_pada
         ) VALUES (
           :reservasiId, :metodeId, :jenisPembayaran, :jumlah,
           'BERHASIL', :referensi, SYSTIMESTAMP
         )
         RETURNING pembayaran_id INTO :pembayaranId`,
        {
          reservasiId: Number(reservasi_id),
          metodeId: Number(metode_id),
          jenisPembayaran: normalizedJenis,
          jumlah,
          referensi,
          pembayaranId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
        { autoCommit: false }
      );

      if (normalizedJenis === 'BIAYA_RESERVASI') {
        await conn.execute(
          `UPDATE RESERVASI
              SET status_reservasi = 'DIKONFIRMASI'
            WHERE reservasi_id = :reservasiId`,
          { reservasiId: Number(reservasi_id) },
          { autoCommit: false }
        );
      }

      return {
        pembayaran_id: insertPay.outBinds.pembayaranId[0],
        referensi_eksternal: referensi,
        jumlah,
        status_pembayaran: 'BERHASIL',
        status_reservasi:
          normalizedJenis === 'BIAYA_RESERVASI'
            ? 'DIKONFIRMASI'
            : reservasi.STATUS_RESERVASI,
      };
    });

    return res.status(201).json({
      success: true,
      message: 'Pembayaran berhasil diproses.',
      data: paymentResult,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
