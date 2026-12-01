import jwt from 'jsonwebtoken';
import { AppError } from './errorHandler.js';

/**
 * Middleware untuk memverifikasi JWT token pada header Authorization: Bearer <token>.
 */
export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Token autentikasi tidak ditemukan.', 401));
  }

  const token = authHeader.split(' ')[1];
  const secret = process.env.JWT_SECRET?.trim();

  if (!secret) {
    return next(new AppError('JWT_SECRET belum dikonfigurasi di server.', 500));
  }

  try {
    const decoded = jwt.verify(token, secret);
    req.user = {
      penggunaId: decoded.penggunaId,
      email: decoded.email,
      peran: decoded.peran,
    };
    return next();
  } catch {
    return next(new AppError('Token tidak valid atau sudah kedaluwarsa.', 401));
  }
}

/**
 * Middleware otorisasi berdasarkan peran pengguna (PENGENDARA, PENGELOLA, ADMIN).
 * @param {...string} allowedRoles
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Autentikasi diperlukan.', 401));
    }
    if (!allowedRoles.includes(req.user.peran)) {
      return next(
        new AppError(
          `Akses ditolak. Fitur ini hanya untuk peran: ${allowedRoles.join(', ')}.`,
          403
        )
      );
    }
    return next();
  };
}
