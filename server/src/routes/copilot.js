import express from 'express';
import helmet from 'helmet';
import { authenticate } from '../middleware/auth.js';
import {
  copilotConcurrencyGuard,
  copilotDailyQuota,
  copilotPerMinuteLimiter,
} from '../middleware/copilot.js';
import {
  chat,
  clearConversations,
  deleteConversation,
  dismissCopilotSuggestion,
  getConversation,
  getCopilotSuggestions,
  listConversations,
  updateConversation,
} from '../controllers/copilotController.js';

const router = express.Router();

router.use(helmet());
router.use(express.json({ limit: '16kb' }));
router.use(authenticate);

// Chat endpoint with concurrency lock, per-minute limiter, and daily MongoDB quota
router.post(
  '/chat',
  copilotConcurrencyGuard,
  copilotPerMinuteLimiter,
  copilotDailyQuota,
  chat
);

// Home "For you" suggestions
router.get('/suggestions', getCopilotSuggestions);
router.post('/suggestions/:kind/:id/dismiss', dismissCopilotSuggestion);

// Conversation history (strictly owner-scoped)
router.get('/conversations', listConversations);
router.get('/conversations/:id', getConversation);
router.patch('/conversations/:id', updateConversation);
router.delete('/conversations/:id', deleteConversation);
router.delete('/conversations', clearConversations);

export default router;
