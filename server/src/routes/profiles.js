import express from 'express';
import {
  getOwnProfile,
  getProfile,
  getProfileByUsername,
  getProfilePosts,
  getProfileAvatar,
  updateOwnProfile,
  updateOwnUsername,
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
router.patch('/me/username', profileUpdateRateLimiter, updateOwnUsername);
router.post(
  '/me/avatar',
  profileAvatarRateLimiter,
  receiveProfileAvatar,
  uploadOwnAvatar
);
router.get('/by-username/:username', getProfileByUsername);
router.get('/:userId/posts', getProfilePosts);
router.get('/:userId/avatar', getProfileAvatar);
router.get('/:userId', getProfile);

export default router;
