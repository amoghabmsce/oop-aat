import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { postRateLimiter } from '../middleware/rateLimiter.js';
import { getFeed } from '../controllers/homeController.js';

const router = express.Router();

router.use(authenticate);
router.get('/', postRateLimiter, getFeed);

export default router;

