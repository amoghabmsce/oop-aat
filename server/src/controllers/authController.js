import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Session from '../models/Session.js';
import { computeSessionLifetime } from '../config/session.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setTokenCookies,
  clearTokenCookies,
} from '../utils/token.js';
import { isEmailAdmin, syncUserRole } from '../utils/adminCheck.js';
import { DEPARTMENTS } from '../../../shared/constants/departments.js';
import {
  buildUsernameCandidates,
  validateUsername,
} from '../../../shared/validators/username.js';
import { sanitizePlainText } from '../utils/profileValidation.js';

const STUDY_YEARS = ['1st', '2nd', '3rd', '4th', 'Postgraduate'];

async function findAvailableSuggestions(seedText, limit = 3) {
  const candidates = buildUsernameCandidates(seedText, 8);
  if (candidates.length === 0) return [];
  const existing = await User.find({ username: { $in: candidates } })
    .select('username')
    .lean();
  const taken = new Set(existing.map((u) => u.username));
  return candidates.filter((c) => !taken.has(c)).slice(0, limit);
}

/**
 * GET /api/auth/username-available?u=...&name=...
 * Public availability check with verified suggestions.
 */
export const checkUsernameAvailability = async (req, res, next) => {
  try {
    const raw = req.query.u;
    const seedName = typeof req.query.name === 'string' ? req.query.name : '';
    const check = validateUsername(raw);

    if (!check.valid) {
      const suggestions = await findAvailableSuggestions(seedName || raw || 'campus');
      return res.json({
        success: true,
        data: {
          available: false,
          reason: check.code,
          message: check.message,
          suggestions,
        },
      });
    }

    const exists = await User.exists({ username: check.normalized });
    if (exists) {
      const suggestions = await findAvailableSuggestions(seedName || check.normalized);
      return res.json({
        success: true,
        data: {
          available: false,
          reason: 'USERNAME_TAKEN',
          message: 'That Campus Connect ID is already taken.',
          suggestions,
        },
      });
    }

    return res.json({
      success: true,
      data: {
        available: true,
        suggestions: [],
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Register a new user
 * POST /api/auth/register
 */
export const register = async (req, res, next) => {
  try {
    const { name, email, password, role, department, yearOfStudy, gradYear, bio, username } =
      req.body;
    const fullName = sanitizePlainText(name);

    if (!fullName || !email || !password || !department) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Name, email, department, and password are required.',
        },
      });
    }

    if (fullName.length < 2 || fullName.length > 60) {
      return res.status(400).json({
        success: false,
        error: {
          field: 'name',
          message: 'Full name must be between 2 and 60 characters.',
        },
      });
    }

    if (!DEPARTMENTS.includes(String(department).trim())) {
      return res.status(400).json({
        success: false,
        error: { field: 'department', message: 'Choose a listed department.' },
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: { message: 'Password must be at least 6 characters long.' },
      });
    }

    // Enforce role assignment: 'admin' is strictly restricted to ADMIN_EMAILS whitelist
    const isAdmin = isEmailAdmin(email);
    const assignedRole = isAdmin ? 'admin' : role === 'faculty' ? 'faculty' : 'student';

    if (assignedRole === 'student' && !STUDY_YEARS.includes(yearOfStudy)) {
      return res.status(400).json({
        success: false,
        error: {
          field: 'yearOfStudy',
          message: 'Year of study is required for students.',
        },
      });
    }

    const usernameCheck = validateUsername(username);
    if (!usernameCheck.valid) {
      return res.status(400).json({
        success: false,
        error: {
          code: usernameCheck.code,
          field: 'username',
          message: usernameCheck.message,
        },
      });
    }

    // Check if user or username already exists
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: { message: 'An account with this email address already exists.' },
      });
    }

    const existingUsername = await User.exists({ username: usernameCheck.normalized });
    if (existingUsername) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'USERNAME_TAKEN',
          field: 'username',
          message: 'That Campus Connect ID is already taken.',
        },
      });
    }

    const user = new User({
      name: fullName,
      email: email.toLowerCase().trim(),
      username: usernameCheck.normalized,
      password,
      role: assignedRole,
      department: department?.trim() || '',
      yearOfStudy: assignedRole === 'student' ? yearOfStudy : '',
      gradYear: gradYear ? Number(gradYear) : null,
      bio: sanitizePlainText(bio),
    });

    // Compute session lifetime (default unremembered session)
    const { expiresAt, maxAgeSeconds, remember } = computeSessionLifetime(assignedRole, false);
    const sessionId = crypto.randomBytes(32).toString('hex');

    await Session.create({
      _id: sessionId,
      userId: user._id,
      role: assignedRole,
      remember,
      expiresAt,
    });

    const jwtLifetimeSeconds = Math.max(1, Math.floor((expiresAt.getTime() - Date.now()) / 1000));

    // Create tokens
    const accessToken = generateAccessToken(user, sessionId, jwtLifetimeSeconds);
    const refreshToken = generateRefreshToken(user);

    user.refreshToken = refreshToken;
    try {
      await user.save();
    } catch (saveErr) {
      if (saveErr?.code === 11000 && saveErr?.keyPattern?.username) {
        await Session.deleteOne({ _id: sessionId }).catch(() => {});
        return res.status(409).json({
          success: false,
          error: {
            code: 'USERNAME_TAKEN',
            field: 'username',
            message: 'That Campus Connect ID is already taken.',
          },
        });
      }
      throw saveErr;
    }

    // Set cookies
    setTokenCookies(res, accessToken, refreshToken, req, maxAgeSeconds);

    res.status(201).json({
      success: true,
      data: {
        user: user.toJSON(),
        accessToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Login user
 * POST /api/auth/login
 */
export const login = async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;

    let isRememberMe = false;
    if (rememberMe !== undefined && rememberMe !== null) {
      if (typeof rememberMe !== 'boolean') {
        return res.status(400).json({
          success: false,
          error: { message: 'rememberMe must be a boolean.' },
        });
      }
      isRememberMe = rememberMe;
    }

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: { message: 'Please provide both email and password.' },
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select('+password +refreshToken');

    if (!user) {
      return res.status(401).json({
        success: false,
        error: { message: 'Invalid email or password.' },
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: { message: 'Invalid email or password.' },
      });
    }

    // Sync role with ADMIN_EMAILS whitelist
    await syncUserRole(user);

    // Cheap expired session cleanup
    await Session.deleteMany({
      expiresAt: { $lte: new Date() },
    }).catch(() => {});

    // Compute session lifetime based on user.role and rememberMe
    const { expiresAt, maxAgeSeconds, remember } = computeSessionLifetime(user.role, isRememberMe);

    // Session fixation protection: always generate a fresh session ID
    const sessionId = crypto.randomBytes(32).toString('hex');

    await Session.create({
      _id: sessionId,
      userId: user._id,
      role: user.role,
      remember,
      expiresAt,
    });

    const jwtLifetimeSeconds = Math.max(1, Math.floor((expiresAt.getTime() - Date.now()) / 1000));

    // Generate tokens bound to this session
    const accessToken = generateAccessToken(user, sessionId, jwtLifetimeSeconds);
    const refreshToken = generateRefreshToken(user);

    // Save refresh token to user
    user.refreshToken = refreshToken;
    try {
      await user.save();
    } catch (saveErr) {
      if (saveErr?.code === 11000 && saveErr?.keyPattern?.username) {
        await Session.deleteOne({ _id: sessionId }).catch(() => {});
        return res.status(409).json({
          success: false,
          error: {
            code: 'USERNAME_TAKEN',
            field: 'username',
            message: 'That Campus Connect ID is already taken.',
          },
        });
      }
      throw saveErr;
    }

    // Set httpOnly cookies
    setTokenCookies(res, accessToken, refreshToken, req, maxAgeSeconds);

    res.status(200).json({
      success: true,
      data: {
        user: user.toJSON(),
        accessToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Refresh access token
 * POST /api/auth/refresh
 */
export const refresh = async (req, res, next) => {
  try {
    const rawRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!rawRefreshToken) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'REFRESH_TOKEN_MISSING',
          message: 'Refresh token is missing. Please log in again.',
        },
      });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(rawRefreshToken);
    } catch (err) {
      clearTokenCookies(res, req);
      return res.status(401).json({
        success: false,
        error: {
          code: 'REFRESH_TOKEN_INVALID',
          message: 'Invalid or expired refresh token. Please log in again.',
        },
      });
    }

    const user = await User.findById(decoded.id).select('+refreshToken');
    if (!user || user.refreshToken !== rawRefreshToken) {
      clearTokenCookies(res, req);
      return res.status(401).json({
        success: false,
        error: {
          code: 'REFRESH_TOKEN_REUSED',
          message: 'Refresh token revoked or invalidated. Please log in again.',
        },
      });
    }

    // Token rotation
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    user.refreshToken = newRefreshToken;
    await user.save();

    // Set updated cookies
    setTokenCookies(res, newAccessToken, newRefreshToken, req);

    res.status(200).json({
      success: true,
      data: {
        user: user.toJSON(),
        accessToken: newAccessToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Logout user
 * POST /api/auth/logout
 */
export const logout = async (req, res, next) => {
  try {
    const rawAccessToken = req.cookies?.accessToken;
    if (rawAccessToken) {
      try {
        const decoded = verifyAccessToken(rawAccessToken);
        if (decoded?.sessionId) {
          await Session.findByIdAndDelete(decoded.sessionId).catch(() => {});
        }
      } catch (err) {
        try {
          const decoded = jwt.decode(rawAccessToken);
          if (decoded?.sessionId) {
            await Session.findByIdAndDelete(decoded.sessionId).catch(() => {});
          }
        } catch {}
      }
    }

    const rawRefreshToken = req.cookies?.refreshToken;

    if (rawRefreshToken) {
      try {
        const decoded = verifyRefreshToken(rawRefreshToken);
        if (decoded?.id) {
          await User.findByIdAndUpdate(decoded.id, { refreshToken: null });
        }
      } catch (err) {
        // Ignore token errors during logout cleanup
      }
    }

    clearTokenCookies(res, req);

    res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current authenticated user profile
 * GET /api/auth/me
 */
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      clearTokenCookies(res, req);
      return res.status(404).json({
        success: false,
        error: { message: 'User profile not found.' },
      });
    }

    // Sync role with current ADMIN_EMAILS whitelist
    await syncUserRole(user);

    res.status(200).json({
      success: true,
      data: {
        user: user.toJSON(),
      },
    });
  } catch (error) {
    next(error);
  }
};
