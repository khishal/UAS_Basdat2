import crypto from 'node:crypto';
import { Router } from 'express';
import { executeQuery, getConnection, withTransaction, oracledb } from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

router.use(authenticate);

/**
 * Menghitung estimasi biaya parkir berdasarkan durasi (dibulatkan ke atas per jam)
 * dan batas tarif maksimal harian (jika ada).
 */
function calculateEstimatedCost(waktuMulai, waktuSelesai, tarifPerJam, tarifMaksHarian) {
  const diffMs = waktuSelesai.getTime() - waktuMulai.getTime();
  const hours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
  let total = hours * Number(tarifPerJam);
  if (tarifMaksHarian !== null && tarifMaksHarian !== undefined) {
    const days = Math.max(1, Math.ceil(hours / 24));
    total = Math.min(total, days * Number(tarifMaksHarian));
  }
  return Number(total.toFixed(2));
}

/**
 * POST /api/reservasi
 * Membuat reservasi baru menggunakan Stored Procedure SP_BUAT_RESERVASI.
 */
router.post('/', async (req, res, next) => {
  let connection;
  try {
    const { kendaraan_id, slot_id, tarif_id, waktu_mulai, waktu_selesai } = req.body;

    if (!kendaraan_id || !slot_id || !tarif_id || !waktu_mulai || !waktu_selesai) {
      throw new AppError(
        'kendaraan_id, slot_id, tarif_id, waktu_mulai, dan waktu_selesai wajib diisi.',
        400
      );
    }

    const startDate = new Date(waktu_mulai);
    const endDate = new Date(waktu_selesai);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new AppError('Format waktu_mulai atau waktu_selesai tidak valid.', 400);
    }

    if (endDate <= startDate) {
      throw new AppError('waktu_selesai harus lebih besar dari waktu_mulai.', 400);
    }

    // Ambil tarif dari database agar biaya dihitung di server (tidak percaya input klien)
    const tarifRes = await executeQuery(
      `SELECT tarif_per_jam, tarif_maks_harian, biaya_reservasi
         FROM TARIF
        WHERE tarif_id = :tarifId
          AND berlaku_mulai <= SYSTIMESTAMP
          AND (berlaku_sampai IS NULL OR berlaku_sampai > SYSTIMESTAMP)`,
      { tarifId: Number(tarif_id) }
    );

    if (tarifRes.rows.length === 0) {
      throw new AppError('Tarif tidak ditemukan atau sudah tidak berlaku.', 400);
    }

    const tarif = tarifRes.rows[0];
    const estimasiBiaya = calculateEstimatedCost(
      startDate,
      endDate,
      tarif.TARIF_PER_JAM,
      tarif.TARIF_MAKS_HARIAN
    );
    const biayaReservasi = Number(tarif.BIAYA_RESERVASI || 0);
    const kodeReservasi = `RSV-${Date.now()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    connection = await getConnection();
    const procRes = await connection.execute(
      `BEGIN
         SP_BUAT_RESERVASI(
           p_pengguna_id     => :penggunaId,
           p_kendaraan_id    => :kendaraanId,
           p_slot_id         => :slotId,
           p_tarif_id        => :tarifId,
           p_waktu_mulai     => :waktuMulai,
           p_waktu_selesai   => :waktuSelesai,
           p_estimasi_biaya  => :estimasiBiaya,
           p_biaya_reservasi => :biayaReservasi,
           p_kode_reservasi  => :kodeReservasi,
           p_reservasi_id    => :reservasiId
         );
       END;`,
      {
        penggunaId: req.user.penggunaId,
        kendaraanId: Number(kendaraan_id),
        slotId: Number(slot_id),
        tarifId: Number(tarif_id),
        waktuMulai: { val: startDate, type: oracledb.DATE },
        waktuSelesai: { val: endDate, type: oracledb.DATE },
        estimasiBiaya,
        biayaReservasi,
        kodeReservasi,
        reservasiId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
      }
    );

    return res.status(201).json({
      success: true,
      message: 'Reservasi berhasil dibuat. Silakan lakukan pembayaran.',
      data: {
        reservasi_id: procRes.outBinds.reservasiId,
        kode_reservasi: kodeReservasi,
        estimasi_biaya: estimasiBiaya,
        biaya_reservasi: biayaReservasi,
        status_reservasi: 'MENUNGGU_PEMBAYARAN',
      },
    });
  } catch (err) {
    return next(err);
  } finally {
    if (connection) {
      await connection.close();
    }
  }
});

/**
 * GET /api/reservasi
 * Mengambil daftar riwayat reservasi milik pengguna yang sedang login.
 */
router.get('/', async (req, res, next) => {
  try {
    const { status } = req.query;
    const conditions = ['r.pengguna_id = :penggunaId'];
    const binds = { penggunaId: req.user.penggunaId };

    if (status) {
      conditions.push('r.status_reservasi = :status');
      binds.status = String(status).trim().toUpperCase();
    }

    const result = await executeQuery(
      `SELECT r.reservasi_id, r.kode_reservasi, r.waktu_mulai, r.waktu_selesai,
              r.estimasi_biaya, r.biaya_reservasi, r.status_reservasi, r.dibuat_pada,
              sp.slot_id, sp.kode_slot, sp.area_lantai,
              lp.lokasi_id, lp.nama_lokasi, lp.alamat, lp.kota,
              k.kendaraan_id, k.plat_nomor, k.merek,
              jk.nama_jenis AS jenis_kendaraan,
              rp.waktu_masuk, rp.waktu_keluar, rp.durasi_menit, rp.biaya_parkir
         FROM RESERVASI r
         JOIN SLOT_PARKIR sp ON sp.slot_id = r.slot_id
         JOIN LOKASI_PARKIR lp ON lp.lokasi_id = sp.lokasi_id
         JOIN KENDARAAN k ON k.kendaraan_id = r.kendaraan_id
         JOIN JENIS_KENDARAAN jk ON jk.jenis_kendaraan_id = k.jenis_kendaraan_id
         LEFT JOIN RIWAYAT_PARKIR rp ON rp.reservasi_id = r.reservasi_id
        WHERE ${conditions.join(' AND ')}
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

/**
 * GET /api/reservasi/:id
 * Mengambil detail lengkap satu reservasi beserta pembayaran dan log perubahan status.
 */
router.get('/:id', async (req, res, next) => {
  try {
    const reservasiId = Number(req.params.id);
    if (Number.isNaN(reservasiId)) {
      throw new AppError('ID reservasi tidak valid.', 400);
    }

    const resvResult = await executeQuery(
      `SELECT r.reservasi_id, r.kode_reservasi, r.pengguna_id, r.waktu_mulai, r.waktu_selesai,
              r.estimasi_biaya, r.biaya_reservasi, r.status_reservasi, r.dibuat_pada,
              sp.slot_id, sp.kode_slot, sp.area_lantai, sp.status_slot,
              lp.lokasi_id, lp.nama_lokasi, lp.alamat, lp.kota,
              k.kendaraan_id, k.plat_nomor, k.merek, k.warna,
              jk.nama_jenis AS jenis_kendaraan,
              t.tarif_per_jam, t.tarif_maks_harian
         FROM RESERVASI r
         JOIN SLOT_PARKIR sp ON sp.slot_id = r.slot_id
         JOIN LOKASI_PARKIR lp ON lp.lokasi_id = sp.lokasi_id
         JOIN KENDARAAN k ON k.kendaraan_id = r.kendaraan_id
         JOIN JENIS_KENDARAAN jk ON jk.jenis_kendaraan_id = k.jenis_kendaraan_id
         JOIN TARIF t ON t.tarif_id = r.tarif_id
        WHERE r.reservasi_id = :reservasiId`,
      { reservasiId }
    );

    if (resvResult.rows.length === 0) {
      throw new AppError('Reservasi tidak ditemukan.', 404);
    }

    const reservasi = resvResult.rows[0];
    if (
      reservasi.PENGGUNA_ID !== req.user.penggunaId &&
      !['ADMIN', 'PENGELOLA'].includes(req.user.peran)
    ) {
      throw new AppError('Anda tidak memiliki akses ke reservasi ini.', 403);
    }

    const [pembayaranRes, riwayatRes, logRes] = await Promise.all([
      executeQuery(
        `SELECT pb.pembayaran_id, pb.jenis_pembayaran, pb.jumlah, pb.status_pembayaran,
                pb.referensi_eksternal, pb.dibuat_pada, pb.dibayar_pada,
                mp.nama_metode, mp.tipe_metode
           FROM PEMBAYARAN pb
           JOIN METODE_PEMBAYARAN mp ON mp.metode_id = pb.metode_id
          WHERE pb.reservasi_id = :reservasiId
          ORDER BY pb.dibuat_pada DESC`,
        { reservasiId }
      ),
      executeQuery(
        `SELECT riwayat_id, waktu_masuk, waktu_keluar, durasi_menit, biaya_parkir, status_sesi
           FROM RIWAYAT_PARKIR
          WHERE reservasi_id = :reservasiId`,
        { reservasiId }
      ),
      executeQuery(
        `SELECT log_id, status_lama, status_baru, waktu_ubah, catatan
           FROM LOG_STATUS_RESERVASI
          WHERE reservasi_id = :reservasiId
          ORDER BY waktu_ubah DESC`,
        { reservasiId }
      ),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        ...reservasi,
        pembayaran: pembayaranRes.rows,
        riwayat_parkir: riwayatRes.rows[0] || null,
        log_status: logRes.rows,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/reservasi/:id/batal
 * Membatalkan reservasi (trigger TRG_LOG_RESERVASI otomatis membebaskan slot & mencatat log).
 */
router.patch('/:id/batal', async (req, res, next) => {
  try {
    const reservasiId = Number(req.params.id);
    if (Number.isNaN(reservasiId)) {
      throw new AppError('ID reservasi tidak valid.', 400);
    }

    await withTransaction(async (conn) => {
      const checkRes = await conn.execute(
        `SELECT r.pengguna_id, r.status_reservasi,
                pg.pengguna_id AS owner_pengguna_id
           FROM RESERVASI r
           JOIN SLOT_PARKIR sp ON sp.slot_id = r.slot_id
           JOIN LOKASI_PARKIR lp ON lp.lokasi_id = sp.lokasi_id
           JOIN PENGELOLA pg ON pg.pengelola_id = lp.pengelola_id
          WHERE r.reservasi_id = :reservasiId
            FOR UPDATE OF r.status_reservasi`,
        { reservasiId },
        { autoCommit: false }
      );

      if (checkRes.rows.length === 0) {
        throw new AppError('Reservasi tidak ditemukan.', 404);
      }

      const row = checkRes.rows[0];
      const isOwnerOrAdmin =
        req.user.peran === 'ADMIN' ||
        (req.user.peran === 'PENGELOLA' &&
          row.OWNER_PENGGUNA_ID === req.user.penggunaId);
      if (row.PENGGUNA_ID !== req.user.penggunaId && !isOwnerOrAdmin) {
        throw new AppError('Anda tidak berhak membatalkan reservasi ini.', 403);
      }

      if (!['MENUNGGU_PEMBAYARAN', 'DIKONFIRMASI'].includes(row.STATUS_RESERVASI)) {
        throw new AppError(
          `Reservasi dengan status ${row.STATUS_RESERVASI} tidak dapat dibatalkan.`,
          400
        );
      }

      await conn.execute(
        `UPDATE RESERVASI
            SET status_reservasi = 'DIBATALKAN'
          WHERE reservasi_id = :reservasiId`,
        { reservasiId },
        { autoCommit: false }
      );
    });

    return res.status(200).json({
      success: true,
      message: 'Reservasi berhasil dibatalkan dan slot telah tersedia kembali.',
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/reservasi/:id/checkin
 * Check-in kendaraan masuk parkir (mengubah status reservasi menjadi AKTIF dan mencatat RIWAYAT_PARKIR).
 */
router.post('/:id/checkin', async (req, res, next) => {
  try {
    const reservasiId = Number(req.params.id);
    if (Number.isNaN(reservasiId)) {
      throw new AppError('ID reservasi tidak valid.', 400);
    }

    await withTransaction(async (conn) => {
      const checkRes = await conn.execute(
        `SELECT pengguna_id, status_reservasi
           FROM RESERVASI
          WHERE reservasi_id = :reservasiId
            FOR UPDATE`,
        { reservasiId },
        { autoCommit: false }
      );

      if (checkRes.rows.length === 0) {
        throw new AppError('Reservasi tidak ditemukan.', 404);
      }

      const row = checkRes.rows[0];
      if (row.STATUS_RESERVASI !== 'DIKONFIRMASI') {
        throw new AppError(
          `Check-in hanya bisa dilakukan untuk reservasi berstatus DIKONFIRMASI (saat ini: ${row.STATUS_RESERVASI}).`,
          400
        );
      }

      await conn.execute(
        `UPDATE RESERVASI
            SET status_reservasi = 'AKTIF'
          WHERE reservasi_id = :reservasiId`,
        { reservasiId },
        { autoCommit: false }
      );

      await conn.execute(
        `INSERT INTO RIWAYAT_PARKIR (reservasi_id, waktu_masuk, status_sesi)
         VALUES (:reservasiId, SYSTIMESTAMP, 'BERLANGSUNG')`,
        { reservasiId },
        { autoCommit: false }
      );
    });

    return res.status(200).json({
      success: true,
      message: 'Check-in berhasil. Status reservasi kini AKTIF.',
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/reservasi/:id/checkout
 * Check-out kendaraan keluar parkir, menghitung durasi & biaya parkir final, serta membebaskan slot.
 */
router.post('/:id/checkout', async (req, res, next) => {
  try {
    const reservasiId = Number(req.params.id);
    if (Number.isNaN(reservasiId)) {
      throw new AppError('ID reservasi tidak valid.', 400);
    }

    const checkoutData = await withTransaction(async (conn) => {
      const checkRes = await conn.execute(
        `SELECT r.status_reservasi, r.waktu_mulai, r.estimasi_biaya,
                rp.riwayat_id, rp.waktu_masuk,
                t.tarif_per_jam, t.tarif_maks_harian
           FROM RESERVASI r
           LEFT JOIN RIWAYAT_PARKIR rp ON rp.reservasi_id = r.reservasi_id
           JOIN TARIF t ON t.tarif_id = r.tarif_id
          WHERE r.reservasi_id = :reservasiId
            FOR UPDATE OF r.status_reservasi`,
        { reservasiId },
        { autoCommit: false }
      );

      if (checkRes.rows.length === 0) {
        throw new AppError('Reservasi tidak ditemukan.', 404);
      }

      const row = checkRes.rows[0];
      if (!['AKTIF', 'DIKONFIRMASI'].includes(row.STATUS_RESERVASI)) {
        throw new AppError(
          `Check-out hanya bisa dilakukan untuk reservasi berstatus DIKONFIRMASI atau AKTIF (saat ini: ${row.STATUS_RESERVASI}).`,
          400
        );
      }

      const waktuMasuk = new Date(row.WAKTU_MASUK || row.WAKTU_MULAI);
      const waktuKeluar = new Date();
      const durasiMenit = Math.max(
        1,
        Math.ceil((waktuKeluar.getTime() - waktuMasuk.getTime()) / (1000 * 60))
      );
      const biayaParkir = calculateEstimatedCost(
        waktuMasuk,
        waktuKeluar,
        row.TARIF_PER_JAM,
        row.TARIF_MAKS_HARIAN
      );

      if (row.RIWAYAT_ID) {
        await conn.execute(
          `UPDATE RIWAYAT_PARKIR
              SET waktu_keluar = SYSTIMESTAMP,
                  durasi_menit = :durasiMenit,
                  biaya_parkir = :biayaParkir,
                  status_sesi  = 'SELESAI'
            WHERE reservasi_id = :reservasiId`,
          { durasiMenit, biayaParkir, reservasiId },
          { autoCommit: false }
        );
      } else {
        await conn.execute(
          `INSERT INTO RIWAYAT_PARKIR (
             reservasi_id, waktu_masuk, waktu_keluar, durasi_menit, biaya_parkir, status_sesi
           ) VALUES (
             :reservasiId, SYSTIMESTAMP, SYSTIMESTAMP, :durasiMenit, :biayaParkir, 'SELESAI'
           )`,
          { reservasiId, durasiMenit, biayaParkir },
          { autoCommit: false }
        );
      }

      await conn.execute(
        `UPDATE RESERVASI
            SET status_reservasi = 'SELESAI'
          WHERE reservasi_id = :reservasiId`,
        { reservasiId },
        { autoCommit: false }
      );

      return { durasi_menit: durasiMenit, biaya_parkir: biayaParkir };
    });

    return res.status(200).json({
      success: true,
      message: 'Check-out berhasil. Sesi parkir telah selesai.',
      data: checkoutData,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
