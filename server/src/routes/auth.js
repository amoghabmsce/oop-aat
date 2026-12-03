import express from 'express';
import {
  register,
  login,
  refresh,
  logout,
  getMe,
  checkUsernameAvailability,
} from '../controllers/authController.js';
import {
  startGoogleAuth,
  googleAuthCallback,
} from '../controllers/googleAuthController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  authRateLimiter,
  usernameAvailabilityRateLimiter,
} from '../middleware/rateLimiter.js';

const router = express.Router();

// Apply auth rate limiter to public authentication endpoints
router.use('/login', authRateLimiter);
router.use('/register', authRateLimiter);
router.use('/google', authRateLimiter);
router.get('/username-available', usernameAvailabilityRateLimiter, checkUsernameAvailability);

// Google OAuth 2.0 PKCE flow endpoints
router.get('/google', startGoogleAuth);
router.get('/google/callback', googleAuthCallback);

// Public password auth endpoints
router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);

// Protected endpoints
router.get('/me', authenticate, getMe);

// Role Guard test endpoints
router.get(
  '/role/student',
  authenticate,
  authorize('student', 'faculty', 'admin'),
  (req, res) => {
    res.json({
      success: true,
      message: `Hello ${req.user.name}, you have Student-level access.`,
      user: req.user,
    });
  }
);

router.get('/role/faculty', authenticate, authorize('faculty', 'admin'), (req, res) => {
  res.json({
    success: true,
    message: `Hello ${req.user.name}, you have Faculty-level access.`,
    user: req.user,
  });
});

router.get('/role/admin', authenticate, authorize('admin'), (req, res) => {
  res.json({
    success: true,
    message: `Hello ${req.user.name}, you have Admin-level access.`,
    user: req.user,
  });
});

export default router;
