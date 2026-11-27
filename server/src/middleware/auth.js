import mongoose from 'mongoose';
import { verifyAccessToken, clearTokenCookies } from '../utils/token.js';
import User from '../models/User.js';
import Session from '../models/Session.js';

/**
 * Validate session expiration against current server time
 */
export const validateSessionExpiry = (session, now = Date.now()) => {
  if (!session) return { valid: false, code: 'AUTH_TOKEN_EXPIRED' };
  if (session.expiresAt && new Date(session.expiresAt).getTime() <= now) {
    return { valid: false, code: 'AUTH_TOKEN_EXPIRED' };
  }
  return { valid: true };
};

/**
 * Authentication Middleware
 * Reads JWT access token from httpOnly cookie or Authorization header.
 * Enforces server-side session validity and expiration.
 */
export const authenticate = async (req, res, next) => {
  try {
    let token = req.cookies?.accessToken;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTH_TOKEN_MISSING',
          message: 'Authentication required. No access token provided.',
        },
      });
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      clearTokenCookies(res, req);
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: {
            code: 'AUTH_TOKEN_EXPIRED',
            message: 'Access token expired. Please refresh your token.',
          },
        });
      }
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTH_TOKEN_INVALID',
          message: 'Invalid access token.',
        },
      });
    }

    // Server-enforced session verification
    if (decoded.sessionId && mongoose.connection.readyState === 1) {
      const session = await Session.findById(decoded.sessionId);
      const check = validateSessionExpiry(session);
      if (!check.valid) {
        if (session) await Session.findByIdAndDelete(session._id).catch(() => {});
        clearTokenCookies(res, req);
        return res.status(401).json({
          success: false,
          error: {
            code: 'AUTH_TOKEN_EXPIRED',
            message: 'Session has expired or ended. Please log in again.',
          },
        });
      }

      req.session = session;
    }

    // Attach user payload
    req.user = decoded;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Role-Based Authorization Middleware
 * Usage: authorize('admin') or authorize('faculty', 'admin')
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTH_REQUIRED',
          message: 'Authentication required before checking permissions.',
        },
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN_ROLE',
          message: `Access denied. Role '${req.user.role}' is not authorized to access this resource. Required roles: ${roles.join(', ')}`,
        },
      });
    }

    next();
  };
};
