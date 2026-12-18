import express from 'express';

const router = express.Router();

router.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'Campus Connect DBMS API',
    timestamp: new Date().toISOString(),
  });
});

export default router;
