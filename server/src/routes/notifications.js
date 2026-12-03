import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { postRateLimiter } from '../middleware/rateLimiter.js';
import {
  deleteNotificationById,
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationReadById,
  markNotificationsRead,
} from '../controllers/notificationController.js';

const router = express.Router();

router.use(authenticate);
router.use(postRateLimiter);

router.get('/', listNotifications);
router.get('/unread-count', getUnreadNotificationCount);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', markNotificationReadById);
router.delete('/:id', deleteNotificationById);
router.post('/read', markNotificationsRead);

export default router;
