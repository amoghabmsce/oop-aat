import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { postRateLimiter } from '../middleware/rateLimiter.js';
import {
  getHomeSessions,
  getHomeSuggestions,
  dismissSuggestion,
  getHomeStatus,
} from '../controllers/homeController.js';

const router = express.Router();

router.use(authenticate);

router.get('/status', postRateLimiter, getHomeStatus);
router.get('/sessions', postRateLimiter, getHomeSessions);
router.get('/suggestions', postRateLimiter, getHomeSuggestions);
router.post('/suggestions/:userId/dismiss', postRateLimiter, dismissSuggestion);

export default router;
