import express from 'express';
import helmet from 'helmet';
import { authenticate, authorize } from '../middleware/auth.js';
import { profileUpdateRateLimiter } from '../middleware/rateLimiter.js';
import {
  copilotConcurrencyGuard,
  copilotPerMinuteLimiter,
} from '../middleware/copilot.js';
import {
  adminGetDraftConfig,
  adminGetPublishedConfig,
  adminGetTrends,
  adminListConfigVersions,
  adminPublishDraftConfig,
  adminRollbackConfig,
  adminSaveDraftConfig,
  cancelProposal,
  chat,
  clearConversations,
  confirmProposal,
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

// Chat endpoint: concurrency lock + per-minute limiter (daily quota enforced after fast-path)
router.post('/chat', copilotConcurrencyGuard, copilotPerMinuteLimiter, chat);

// Profile proposal confirm / cancel (owner-only)
router.post('/proposals/:id/confirm', profileUpdateRateLimiter, confirmProposal);
router.post('/proposals/:id/cancel', cancelProposal);

// Home "For you" suggestions
router.get('/suggestions', getCopilotSuggestions);
router.post('/suggestions/:kind/:id/dismiss', dismissCopilotSuggestion);

// Conversation history (strictly owner-scoped)
router.get('/conversations', listConversations);
router.get('/conversations/:id', getConversation);
router.patch('/conversations/:id', updateConversation);
router.delete('/conversations/:id', deleteConversation);
router.delete('/conversations', clearConversations);

// Admin agent configuration & aggregate trends
router.get('/admin/config/versions', authorize('admin'), adminListConfigVersions);
router.get('/admin/config/published', authorize('admin'), adminGetPublishedConfig);
router.get('/admin/config/draft', authorize('admin'), adminGetDraftConfig);
router.put('/admin/config/draft', authorize('admin'), adminSaveDraftConfig);
router.post('/admin/config/publish', authorize('admin'), adminPublishDraftConfig);
router.post('/admin/config/rollback/:version', authorize('admin'), adminRollbackConfig);
router.get('/admin/trends', authorize('admin'), adminGetTrends);

export default router;
