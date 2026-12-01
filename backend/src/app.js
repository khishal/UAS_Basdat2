import express from 'express';
import cors from 'cors';
import { executeQuery } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import lokasiRoutes from './routes/lokasiRoutes.js';
import kendaraanRoutes from './routes/kendaraanRoutes.js';
import reservasiRoutes from './routes/reservasiRoutes.js';
import pembayaranRoutes from './routes/pembayaranRoutes.js';
import pengelolaRoutes from './routes/pengelolaRoutes.js';

const app = express();

app.use(
  cors({
    origin: (process.env.CORS_ORIGIN || '*').trim(),
    credentials: true,
  })
);
app.use(express.json());

/**
 * GET /api/health
 * Health check endpoint untuk memastikan server & koneksi Oracle Database berjalan.
 */
app.get('/api/health', async (req, res) => {
  try {
    await executeQuery('SELECT 1 AS STATUS FROM DUAL');
    return res.status(200).json({
      success: true,
      status: 'OK',
      service: 'ParkirTemu Backend API',
      database: 'CONNECTED',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(503).json({
      success: false,
      status: 'DEGRADED',
      service: 'ParkirTemu Backend API',
      database: 'DISCONNECTED',
      message: err.message,
    });
  }
});

// Routes utama
app.use('/api/auth', authRoutes);
app.use('/api/lokasi', lokasiRoutes);
app.use('/api/kendaraan', kendaraanRoutes);
app.use('/api/reservasi', reservasiRoutes);
app.use('/api/pembayaran', pembayaranRoutes);
app.use('/api/pengelola', pengelolaRoutes);

// 404 Handler
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

// Global Error Handler
app.use(errorHandler);

export default app;
