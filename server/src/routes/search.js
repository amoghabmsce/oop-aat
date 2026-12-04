import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { searchRateLimiter } from '../middleware/rateLimiter.js';
import { searchCampus, getSearchSuggestions } from '../controllers/searchController.js';

const router = express.Router();

router.use(authenticate);

router.get('/', searchRateLimiter, searchCampus);
router.get('/suggestions', searchRateLimiter, getSearchSuggestions);

export default router;

