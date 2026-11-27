import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { postRateLimiter } from '../middleware/rateLimiter.js';
import { getUserProfile } from '../controllers/userController.js';

const router = express.Router();

router.use(authenticate);
router.get('/:id', postRateLimiter, getUserProfile);

export default router;

