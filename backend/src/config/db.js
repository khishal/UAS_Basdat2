import oracledb from 'oracledb';

// Mengembalikan hasil query sebagai object { KOLOM: nilai }
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
// Ambil CLOB sebagai string secara otomatis jika ada
oracledb.fetchAsString = [oracledb.CLOB];

let pool = null;

/**
 * Menginisialisasi Oracle connection pool (Thin Mode - tidak memerlukan Oracle Instant Client).
 */
export async function initPool() {
  if (pool) return pool;

  const user = process.env.DB_USER?.trim();
  const password = process.env.DB_PASSWORD?.trim();
  const connectString = process.env.DB_CONNECT_STRING?.trim();

  if (!user || !password || !connectString) {
    throw new Error(
      'Konfigurasi database belum lengkap. Pastikan DB_USER, DB_PASSWORD, dan DB_CONNECT_STRING diatur di file .env.'
    );
  }

  const poolConfig = {
    user,
    password,
    connectString,
    poolMin: Number(process.env.DB_POOL_MIN ?? (process.env.VERCEL ? 0 : 2)),
    poolMax: Number(process.env.DB_POOL_MAX || 10),
    poolIncrement: Number(process.env.DB_POOL_INCREMENT || 1),
    sessionCallback: async (connection, _requestedTag, callback) => {
      try {
        await connection.execute("ALTER SESSION SET TIME_ZONE = '+07:00'");
        callback();
      } catch (err) {
        callback(err);
      }
    },
  };

  // Opsional: dukungan mTLS Wallet untuk Oracle Cloud Autonomous Database (serverless)
  if (process.env.DB_WALLET_PEM) {
    poolConfig.walletContent = process.env.DB_WALLET_PEM;
    if (process.env.DB_WALLET_PASSWORD) {
      poolConfig.walletPassword = process.env.DB_WALLET_PASSWORD;
    }
  }

  pool = await oracledb.createPool(poolConfig);

  return pool;
}

/**
 * Menutup connection pool saat server dimatikan.
 */
export async function closePool() {
  if (pool) {
    await pool.close(10);
    pool = null;
  }
}

/**
 * Mengambil koneksi dari pool.
 */
export async function getConnection() {
  if (!pool) {
    await initPool();
  }
  return pool.getConnection();
}

/**
 * Menjalankan satu query menggunakan bind variables dan auto-close koneksi.
 * @param {string} sql - Query SQL dengan bind variables (:param)
 * @param {object|Array} binds - Nilai bind variables
 * @param {object} options - Opsi eksekusi oracledb (default autoCommit: true untuk query tunggal)
 */
export async function executeQuery(sql, binds = {}, options = {}) {
  let connection;
  try {
    connection = await getConnection();
    const execOptions = {
      autoCommit: true,
      ...options,
    };
    return await connection.execute(sql, binds, execOptions);
  } finally {
    if (connection) {
      await connection.close();
    }
  }
}

/**
 * Menjalankan beberapa operasi SQL dalam satu transaksi atomik (COMMIT / ROLLBACK).
 * @param {Function} callback - Async function yang menerima parameter `connection`
 */
export async function withTransaction(callback) {
  let connection;
  try {
    connection = await getConnection();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error('Gagal melakukan rollback:', rollbackErr);
      }
    }
    throw err;
  } finally {
    if (connection) {
      await connection.close();
    }
  }
}

export { oracledb };
