import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { executeQuery, withTransaction, oracledb } from '../config/db.js';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

const router = Router();

function signToken(user) {
  return jwt.sign(
    {
      penggunaId: user.penggunaId,
      email: user.email,
      peran: user.peran,
    },
    process.env.JWT_SECRET?.trim(),
    { expiresIn: (process.env.JWT_EXPIRES_IN || '1d').trim() }
  );
}

/**
 * POST /api/auth/register
 * Mendaftarkan akun baru (PENGENDARA atau PENGELOLA).
 */
router.post('/register', async (req, res, next) => {
  try {
    const {
      nama_lengkap,
      email,
      no_telepon = null,
      password,
      peran = 'PENGENDARA',
      nama_usaha = null,
      alamat_usaha = null,
      no_telepon_usaha = null,
    } = req.body;

    if (!nama_lengkap || !email || !password) {
      throw new AppError('nama_lengkap, email, dan password wajib diisi.', 400);
    }

    if (password.length < 6) {
      throw new AppError('Password minimal 6 karakter.', 400);
    }

    const normalizedRole = String(peran).toUpperCase();
    if (!['PENGENDARA', 'PENGELOLA'].includes(normalizedRole)) {
      throw new AppError('Peran hanya boleh PENGENDARA atau PENGELOLA.', 400);
    }

    if (normalizedRole === 'PENGELOLA' && !nama_usaha) {
      throw new AppError('nama_usaha wajib diisi untuk akun PENGELOLA.', 400);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const normalizedEmail = String(email).trim().toLowerCase();

    const createdUser = await withTransaction(async (conn) => {
      const userResult = await conn.execute(
        `INSERT INTO PENGGUNA (nama_lengkap, email, no_telepon, password_hash, peran)
         VALUES (:namaLengkap, :email, :noTelepon, :passwordHash, :peran)
         RETURNING pengguna_id INTO :penggunaId`,
        {
          namaLengkap: nama_lengkap.trim(),
          email: normalizedEmail,
          noTelepon: no_telepon,
          passwordHash,
          peran: normalizedRole,
          penggunaId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
        { autoCommit: false }
      );

      const penggunaId = userResult.outBinds.penggunaId[0];
      let pengelolaId = null;

      if (normalizedRole === 'PENGELOLA') {
        const pengelolaResult = await conn.execute(
          `INSERT INTO PENGELOLA (pengguna_id, nama_usaha, alamat_usaha, no_telepon_usaha)
           VALUES (:penggunaId, :namaUsaha, :alamatUsaha, :noTeleponUsaha)
           RETURNING pengelola_id INTO :pengelolaId`,
          {
            penggunaId,
            namaUsaha: nama_usaha.trim(),
            alamatUsaha: alamat_usaha,
            noTeleponUsaha: no_telepon_usaha,
            pengelolaId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
          },
          { autoCommit: false }
        );
        pengelolaId = pengelolaResult.outBinds.pengelolaId[0];
      }

      return {
        penggunaId,
        pengelolaId,
        namaLengkap: nama_lengkap.trim(),
        email: normalizedEmail,
        peran: normalizedRole,
      };
    });

    const token = signToken(createdUser);

    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil.',
      data: {
        token,
        user: createdUser,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/auth/login
 * Masuk menggunakan email dan password, mengembalikan JWT token.
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError('Email dan password wajib diisi.', 400);
    }

    const result = await executeQuery(
      `SELECT p.pengguna_id, p.nama_lengkap, p.email, p.no_telepon,
              p.password_hash, p.peran, p.status_akun,
              pg.pengelola_id, pg.nama_usaha, pg.status_verifikasi
         FROM PENGGUNA p
         LEFT JOIN PENGELOLA pg ON pg.pengguna_id = p.pengguna_id
        WHERE LOWER(p.email) = :email`,
      { email: String(email).trim().toLowerCase() }
    );

    if (result.rows.length === 0) {
      throw new AppError('Email atau password salah.', 401);
    }

    const user = result.rows[0];
    if (user.STATUS_AKUN !== 'AKTIF') {
      throw new AppError(`Akun tidak aktif (${user.STATUS_AKUN}).`, 403);
    }

    const isMatch = await bcrypt.compare(password, user.PASSWORD_HASH);
    if (!isMatch) {
      throw new AppError('Email atau password salah.', 401);
    }

    const payload = {
      penggunaId: user.PENGGUNA_ID,
      email: user.EMAIL,
      peran: user.PERAN,
    };
    const token = signToken(payload);

    return res.status(200).json({
      success: true,
      message: 'Login berhasil.',
      data: {
        token,
        user: {
          penggunaId: user.PENGGUNA_ID,
          namaLengkap: user.NAMA_LENGKAP,
          email: user.EMAIL,
          noTelepon: user.NO_TELEPON,
          peran: user.PERAN,
          pengelolaId: user.PENGELOLA_ID || null,
          namaUsaha: user.NAMA_USAHA || null,
          statusVerifikasi: user.STATUS_VERIFIKASI || null,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/auth/me
 * Mengambil profil pengguna yang sedang login.
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await executeQuery(
      `SELECT p.pengguna_id, p.nama_lengkap, p.email, p.no_telepon,
              p.peran, p.status_akun, p.dibuat_pada,
              pg.pengelola_id, pg.nama_usaha, pg.alamat_usaha, pg.status_verifikasi
         FROM PENGGUNA p
         LEFT JOIN PENGELOLA pg ON pg.pengguna_id = p.pengguna_id
        WHERE p.pengguna_id = :penggunaId`,
      { penggunaId: req.user.penggunaId }
    );

    if (result.rows.length === 0) {
      throw new AppError('Pengguna tidak ditemukan.', 404);
    }

    return res.status(200).json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/auth/profile
 * Memperbarui profil pengguna (nama_lengkap, email, no_telepon).
 */
router.patch('/profile', authenticate, async (req, res, next) => {
  try {
    const { nama_lengkap, email, no_telepon } = req.body;
    const fields = [];
    const binds = { penggunaId: req.user.penggunaId };

    if (nama_lengkap !== undefined) {
      fields.push('nama_lengkap = :namaLengkap');
      binds.namaLengkap = String(nama_lengkap).trim();
    }
    if (email !== undefined) {
      fields.push('email = :email');
      binds.email = String(email).trim().toLowerCase();
    }
    if (no_telepon !== undefined) {
      fields.push('no_telepon = :noTelepon');
      binds.noTelepon = String(no_telepon).trim();
    }

    if (fields.length === 0) {
      throw new AppError('Tidak ada data yang diperbarui.', 400);
    }

    await executeQuery(
      `UPDATE PENGGUNA SET ${fields.join(', ')} WHERE pengguna_id = :penggunaId`,
      binds
    );

    return res.status(200).json({
      success: true,
      message: 'Profil berhasil diperbarui.',
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/auth/password
 * Memperbarui password pengguna yang sedang login.
 */
router.patch('/password', authenticate, async (req, res, next) => {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password) {
      throw new AppError('current_password dan new_password wajib diisi.', 400);
    }
    if (new_password.length < 6) {
      throw new AppError('Password baru minimal 6 karakter.', 400);
    }

    const userRes = await executeQuery(
      `SELECT password_hash FROM PENGGUNA WHERE pengguna_id = :penggunaId`,
      { penggunaId: req.user.penggunaId }
    );
    if (userRes.rows.length === 0) {
      throw new AppError('Pengguna tidak ditemukan.', 404);
    }

    const valid = await bcrypt.compare(current_password, userRes.rows[0].PASSWORD_HASH);
    if (!valid) {
      throw new AppError('Password saat ini tidak sesuai.', 401);
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await executeQuery(
      `UPDATE PENGGUNA SET password_hash = :newHash WHERE pengguna_id = :penggunaId`,
      { newHash, penggunaId: req.user.penggunaId }
    );

    return res.status(200).json({
      success: true,
      message: 'Password berhasil diperbarui.',
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
