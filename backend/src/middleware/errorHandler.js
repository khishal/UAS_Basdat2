/**
 * Custom Error class untuk error aplikasi yang terstruktur.
 */
export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

/**
 * Mengekstrak pesan bersih dari error Oracle PL/SQL (ORA-20xxx).
 */
function extractOracleUserMessage(message) {
  const match = message.match(/ORA-20\d{3}:\s*([^\n]+)/);
  return match ? match[1].trim() : message;
}

/**
 * Middleware error handling terpusat untuk Express.
 */
export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  // Penanganan error spesifik Oracle Database
  if (err && typeof err.errorNum === 'number') {
    const { errorNum, message } = err;

    // ORA-20001 s.d. ORA-20007 dari SP_BUAT_RESERVASI
    if (errorNum >= 20001 && errorNum <= 20099) {
      const statusCode = errorNum === 20003 || errorNum === 20006 ? 409 : 400;
      return res.status(statusCode).json({
        success: false,
        message: extractOracleUserMessage(message),
        oracleCode: `ORA-${errorNum}`,
      });
    }

    // ORA-00001: Unique constraint violated
    if (errorNum === 1) {
      return res.status(409).json({
        success: false,
        message: 'Data sudah terdaftar (melanggar batasan unik pada database).',
        oracleCode: 'ORA-00001',
      });
    }

    // ORA-02290: Check constraint violated
    if (errorNum === 2290) {
      return res.status(400).json({
        success: false,
        message: 'Nilai input tidak memenuhi aturan validasi database.',
        oracleCode: 'ORA-02290',
      });
    }

    // ORA-02291 / ORA-02292: Integrity constraint (FK) violated
    if (errorNum === 2291 || errorNum === 2292) {
      return res.status(400).json({
        success: false,
        message: 'Referensi data terkait tidak ditemukan atau masih digunakan.',
        oracleCode: `ORA-${errorNum}`,
      });
    }
  }

  console.error('Unhandled Server Error:', err);
  return res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === 'production'
        ? 'Terjadi kesalahan internal pada server.'
        : err.message || 'Terjadi kesalahan internal pada server.',
  });
}
