import express from 'express';
import healthRoutes from './health.js';
import authRoutes from './auth.js';
import profileRoutes from './profiles.js';
import postRoutes from './posts.js';
import teammateRoutes from './teammates.js';
import skillRoutes from './skills.js';
import feedRoutes from './feed.js';
import homeRoutes from './home.js';
import sessionRoutes from './sessions.js';
import userRoutes from './users.js';
import notificationRoutes from './notifications.js';
import searchRoutes from './search.js';
import copilotRoutes from './copilot.js';

const router = express.Router();

// Mount sub-routes
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/profiles', profileRoutes);
router.use('/posts', postRoutes);
router.use('/teammates', teammateRoutes);
router.use('/skills', skillRoutes);
router.use('/feed', feedRoutes);
router.use('/home', homeRoutes);
router.use('/sessions', sessionRoutes);
router.use('/users', userRoutes);
router.use('/notifications', notificationRoutes);
router.use('/search', searchRoutes);
router.use('/copilot', copilotRoutes);

export default router;
