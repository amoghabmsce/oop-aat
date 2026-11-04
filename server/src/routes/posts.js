import express from 'express';
import { createPost, deletePost, listPosts } from '../controllers/postController.js';
import { authenticate } from '../middleware/auth.js';
import { postRateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(authenticate, postRateLimiter);
router.get('/', listPosts);
router.post('/', createPost);
router.delete('/:postId', deletePost);

export default router;
