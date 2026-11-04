import express from 'express';
import { authenticate } from '../middleware/auth.js';
import { skillShareRateLimiter } from '../middleware/rateLimiter.js';
import {
  listSkillPosts,
  getSkillPost,
  createSkillPost,
  closeSkillPost,
  reopenSkillPost,
  deleteSkillPost,
  createSkillRequest,
  listSkillRequests,
  getPendingRequestCount,
  confirmSkillRequest,
  declineSkillRequest,
  cancelSkillRequest,
  cancelSkillConnection,
  createSkillSession,
  cancelSkillSession,
  getUpcomingSkillSessions,
} from '../controllers/skillShareController.js';

const router = express.Router();

// All skill routes require authentication
router.use(authenticate);

// Skill Posts
router.get('/posts', listSkillPosts);
router.post('/posts', skillShareRateLimiter, createSkillPost);
router.get('/posts/:id', getSkillPost);
router.patch('/posts/:id/close', skillShareRateLimiter, closeSkillPost);
router.patch('/posts/:id/reopen', skillShareRateLimiter, reopenSkillPost);
router.delete('/posts/:id', deleteSkillPost);

// Skill Requests
router.post('/requests', skillShareRateLimiter, createSkillRequest);
router.get('/requests', listSkillRequests);
router.get('/requests/pending-count', getPendingRequestCount);
router.patch('/requests/:id/confirm', skillShareRateLimiter, confirmSkillRequest);
router.patch('/requests/:id/decline', skillShareRateLimiter, declineSkillRequest);
router.patch('/requests/:id/cancel', skillShareRateLimiter, cancelSkillRequest);
router.patch('/requests/:id/cancel-connection', skillShareRateLimiter, cancelSkillConnection);

// Skill Sessions
router.post('/sessions', skillShareRateLimiter, createSkillSession);
router.patch('/sessions/:id/cancel', skillShareRateLimiter, cancelSkillSession);
router.get('/sessions/upcoming', getUpcomingSkillSessions);

export default router;
