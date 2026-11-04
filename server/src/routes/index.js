import express from 'express';
import healthRoutes from './health.js';
import authRoutes from './auth.js';
import profileRoutes from './profiles.js';
import postRoutes from './posts.js';
import teammateRoutes from './teammates.js';
import skillRoutes from './skills.js';

const router = express.Router();

// Mount sub-routes
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/profiles', profileRoutes);
router.use('/posts', postRoutes);
router.use('/teammates', teammateRoutes);
router.use('/skills', skillRoutes);

export default router;
