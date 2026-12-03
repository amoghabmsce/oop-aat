import express from 'express';
import {
  listPosts,
  getPost,
  getMyTeamCount,
  createPost,
  setStatus,
  deletePost,
  requestToJoin,
  cancelRequest,
  admitApplicant,
  declineApplicant,
  leaveTeam,
  removeMember,
} from '../controllers/teammateController.js';
import {
  listPastTeammates,
  deletePastTeammateEntry,
} from '../controllers/teamHistoryController.js';
import { authenticate } from '../middleware/auth.js';
import { teammateActionRateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// All teammate endpoints require authentication
router.use(authenticate);

// Read routes
router.get('/', listPosts);
router.get('/my-team-count', getMyTeamCount);
router.get('/past', teammateActionRateLimiter, listPastTeammates);
router.delete('/past/:id', teammateActionRateLimiter, deletePastTeammateEntry);
router.get('/:id', getPost);

// Host & Lifecycle actions
router.post('/', teammateActionRateLimiter, createPost);
router.post('/:id/status', setStatus);
router.delete('/:id', deletePost);

// Member actions
router.post('/:id/join', teammateActionRateLimiter, requestToJoin);
router.delete('/:id/join', cancelRequest);
router.post('/:id/applicants/:userId/admit', teammateActionRateLimiter, admitApplicant);
router.post('/:id/applicants/:userId/decline', declineApplicant);
router.post('/:id/leave', leaveTeam);
router.delete('/:id/members/:userId', removeMember);

export default router;

