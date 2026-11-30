import 'dotenv/config';
import app from './app.js';
import { initPool, closePool } from './config/db.js';

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await initPool();
    console.log('[DB] Oracle Connection Pool berhasil diinisialisasi.');
  } catch (err) {
    console.warn(
      '[DB] Peringatan: Koneksi Oracle belum terhubung saat startup:',
      err.message
    );
  }

  const server = app.listen(PORT, () => {
    console.log(`[SERVER] ParkirTemu Backend berjalan di http://localhost:${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[SERVER] Menerima sinyal ${signal}, menutup server...`);
    server.close(async () => {
      try {
        await closePool();
        console.log('[DB] Connection pool ditutup.');
      } catch (err) {
        console.error('[DB] Gagal menutup pool:', err.message);
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
