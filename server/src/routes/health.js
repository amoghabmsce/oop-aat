import express from 'express';
import { query } from '../config/db.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    await query('SELECT 1 AS ok');
    res.status(200).json({
      success: true,
      status: 'ok',
      service: 'Campus Connect DBMS API',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      success: false,
      error: {
        code: 'DB_UNAVAILABLE',
        message: 'MySQL database is currently unreachable.',
      },
    });
  }
});

export default router;
