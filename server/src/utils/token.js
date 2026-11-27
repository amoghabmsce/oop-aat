import jwt from 'jsonwebtoken';
import { isHttpsRequest } from './oauthState.js';

const ACCESS_TOKEN_SECRET =
  process.env.JWT_ACCESS_SECRET || 'campus_connect_jwt_access_fallback_secret_key';
const REFRESH_TOKEN_SECRET =
  process.env.JWT_REFRESH_SECRET || 'campus_connect_jwt_refresh_fallback_secret_key';

// Durations
const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

export const ACCESS_COOKIE_MAX_AGE = 15 * 60 * 1000; // 15 mins in ms
export const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days in ms

/**
 * Generate a short-lived or session-bound access token
 */
export const generateAccessToken = (user, sessionId = null, expiresIn = null) => {
  const payload = {
    id: user._id || user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  };

  if (sessionId) {
    payload.sessionId = sessionId;
  }

  const signOptions = {};
  if (expiresIn) {
    signOptions.expiresIn = expiresIn;
  } else if (!sessionId) {
    signOptions.expiresIn = ACCESS_TOKEN_EXPIRY;
  }

  return jwt.sign(payload, ACCESS_TOKEN_SECRET, signOptions);
};

/**
 * Generate a long-lived refresh token
 */
export const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      id: user._id || user.id,
    },
    REFRESH_TOKEN_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );
};

/**
 * Verify access token
 */
export const verifyAccessToken = (token) => {
  return jwt.verify(token, ACCESS_TOKEN_SECRET);
};

/**
 * Verify refresh token
 */
export const verifyRefreshToken = (token) => {
  return jwt.verify(token, REFRESH_TOKEN_SECRET);
};

/**
 * Set auth tokens as httpOnly secure cookies
 * When maxAgeSeconds is null or omitted, cookies are set as browser session cookies (no Max-Age, no Expires).
 * When maxAgeSeconds is provided, cookies are persistent with Max-Age = maxAgeSeconds.
 */
export const setTokenCookies = (res, accessToken, refreshToken, req, maxAgeSeconds = null) => {
  const secure = isHttpsRequest(req);

  // Access Token Cookie
  const accessCookieOptions = {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
  };
  if (typeof maxAgeSeconds === 'number' && maxAgeSeconds > 0) {
    accessCookieOptions.maxAge = maxAgeSeconds * 1000;
  }
  res.cookie('accessToken', accessToken, accessCookieOptions);

  // Refresh Token Cookie (optional)
  if (refreshToken) {
    const refreshCookieOptions = {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
    };
    if (typeof maxAgeSeconds === 'number' && maxAgeSeconds > 0) {
      refreshCookieOptions.maxAge = maxAgeSeconds * 1000;
    }
    res.cookie('refreshToken', refreshToken, refreshCookieOptions);
  }
};

/**
 * Clear auth cookies
 */
export const clearTokenCookies = (res, req) => {
  const cookieOptions = {
    httpOnly: true,
    secure: isHttpsRequest(req),
    sameSite: 'lax',
    path: '/',
  };

  res.clearCookie('accessToken', cookieOptions);
  res.clearCookie('refreshToken', cookieOptions);
};
