import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { postRateLimiter } from '../middleware/rateLimiter.js';
import {
  listNotifications,
  markNotificationsRead,
} from '../controllers/notificationController.js';

const router = express.Router();

router.use(authenticate);

router.get('/', postRateLimiter, listNotifications);
router.post('/read', postRateLimiter, markNotificationsRead);

export default router;

