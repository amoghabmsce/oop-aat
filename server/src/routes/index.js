import express from 'express';
import healthRoutes from './health.js';

const router = express.Router();

// Mount sub-routes
router.use('/health', healthRoutes);

export default router;
