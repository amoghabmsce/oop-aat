import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { postRateLimiter } from '../middleware/rateLimiter.js';
import { getUpcomingSessions } from '../controllers/homeController.js';

const router = express.Router();

router.use(authenticate);
router.get('/upcoming', postRateLimiter, getUpcomingSessions);

export default router;

