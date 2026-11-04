import express from 'express';
import {
  getOwnProfile,
  getProfile,
  getProfileAvatar,
  updateOwnProfile,
  uploadOwnAvatar,
} from '../controllers/profileController.js';
import { authenticate } from '../middleware/auth.js';
import { receiveProfileAvatar } from '../middleware/profileUpload.js';
import {
  profileAvatarRateLimiter,
  profileUpdateRateLimiter,
} from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(authenticate);
router.get('/me', getOwnProfile);
router.patch('/me', profileUpdateRateLimiter, updateOwnProfile);
router.post(
  '/me/avatar',
  profileAvatarRateLimiter,
  receiveProfileAvatar,
  uploadOwnAvatar
);
router.get('/:userId/avatar', getProfileAvatar);
router.get('/:userId', getProfile);

export default router;
