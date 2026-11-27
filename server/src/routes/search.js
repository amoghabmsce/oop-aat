import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { postRateLimiter } from '../middleware/rateLimiter.js';
import { searchCampus } from '../controllers/searchController.js';

const router = express.Router();

router.use(authenticate);

router.get('/', postRateLimiter, searchCampus);

export default router;

