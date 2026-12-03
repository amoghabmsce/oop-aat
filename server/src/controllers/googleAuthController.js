import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import Session from '../models/Session.js';
import { computeSessionLifetime } from '../config/session.js';
import {
  generateAccessToken,
  generateRefreshToken,
  setTokenCookies,
  verifyAccessToken,
  verifyRefreshToken,
} from '../utils/token.js';
import OAuthAttempt from '../models/OAuthAttempt.js';
import {
  clearOAuthStateCookie,
  decryptOAuthState,
  encryptOAuthState,
  oauthCookieOptions,
  OAUTH_BOOT_ID,
  OAUTH_STATE_MAX_AGE,
  OAUTH_STATE_COOKIE,
  validateOAuthStateConfig,
} from '../utils/oauthState.js';
import { isEmailAdmin } from '../utils/adminCheck.js';
import { DEPARTMENTS } from '../../../shared/constants/departments.js';
import { validateUsername } from '../../../shared/validators/username.js';
import { sanitizePlainText } from '../utils/profileValidation.js';

const STUDY_YEARS = ['1st', '2nd', '3rd', '4th', 'Postgraduate'];

const getRedirectUri = () => {
  if (process.env.SERVER_URL && !process.env.SERVER_URL.includes('localhost')) {
    return `${process.env.SERVER_URL.replace(/\/$/, '')}/api/auth/google/callback`;
  }
  return (
    process.env.GOOGLE_REDIRECT_URI ||
    `${process.env.SERVER_URL || 'http://localhost:5000'}/api/auth/google/callback`
  );
};

const getFrontendUrl = () => {
  const candidate = (process.env.CLIENT_URL || '').trim().split(/\s+/)[0];
  try {
    return candidate ? new URL(candidate).origin : 'http://localhost:5173';
  } catch {
    return 'http://localhost:5173';
  }
};

const sanitizeReturnTo = (value) => {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    value.length > 2048
  ) {
    return '/';
  }
  try {
    const url = new URL(value, getFrontendUrl());
    if (url.origin !== new URL(getFrontendUrl()).origin) return '/';
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '/';
  }
};

const redirectToFrontend = (res, returnTo = '/') =>
  res.redirect(302, new URL(sanitizeReturnTo(returnTo), getFrontendUrl()).toString());

const redirectToLogin = (res, errorCode) => {
  const loginUrl = new URL('/login', getFrontendUrl());
  loginUrl.searchParams.set('error', errorCode);
  return res.redirect(302, loginUrl.toString());
};

const findAuthenticatedUser = async (req) => {
  let userId;
  let fromRefreshToken = false;
  const accessToken = req.cookies?.accessToken;
  if (accessToken) {
    try {
      userId = verifyAccessToken(accessToken).id;
    } catch {
      userId = undefined;
    }
  }

  const refreshToken = req.cookies?.refreshToken;
  if (!userId && refreshToken) {
    try {
      userId = verifyRefreshToken(refreshToken).id;
      fromRefreshToken = true;
    } catch {
      userId = undefined;
    }
  }
  if (!userId) return null;

  const user = await User.findById(userId).select('+refreshToken');
  if (
    !user ||
    user.status !== 'active' ||
    (fromRefreshToken && user.refreshToken !== refreshToken)
  ) {
    return null;
  }
  return user;
};

const getOAuthClient = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = getRedirectUri();

  if (!clientId || !clientSecret) {
    throw new Error('Google OAuth Client credentials not configured in environment.');
  }

  return new OAuth2Client(clientId, clientSecret, redirectUri);
};

/**
 * Generate PKCE code_challenge and state, and begin Google OAuth flow
 * GET /api/auth/google
 */
export const startGoogleAuth = async (req, res, next) => {
  try {
    validateOAuthStateConfig();
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'AUTH_SERVER_ERROR',
          message: 'Google Client ID is not configured on the server.',
        },
      });
    }

    // 1. Generate cryptographic random state to prevent CSRF
    const state = crypto.randomBytes(24).toString('hex');
    const department = String(req.query.department || '').trim();
    const yearOfStudy = String(req.query.yearOfStudy || '').trim();
    const rawUsername = String(req.query.username || '').trim();
    const returnTo = sanitizeReturnTo(req.query.returnTo);
    const rememberMe = req.query.rememberMe === 'true';
    const hasSignupData = Boolean(department || yearOfStudy || rawUsername);
    if (
      hasSignupData &&
      (!DEPARTMENTS.includes(department) || !STUDY_YEARS.includes(yearOfStudy))
    ) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'AUTH_SIGNUP_PROFILE_REQUIRED',
          message: 'Choose a valid department and year of study before signing up.',
        },
      });
    }

    let validUsername = null;
    if (hasSignupData) {
      const usernameCheck = validateUsername(rawUsername);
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
      validUsername = usernameCheck.normalized;
    }

    // 2. Generate PKCE code_verifier (high-entropy cryptographic random string)
    const codeVerifier = crypto.randomBytes(32).toString('base64url');

    // 3. Derive PKCE code_challenge (SHA-256 base64url)
    const codeChallenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    await OAuthAttempt.create({
      _id: crypto.createHash('sha256').update(state).digest('hex'),
      bootId: OAUTH_BOOT_ID,
      expiresAt: new Date(Date.now() + OAUTH_STATE_MAX_AGE),
    });

    res.cookie(
      OAUTH_STATE_COOKIE,
      encryptOAuthState({
        state,
        codeVerifier,
        returnTo,
        rememberMe,
        ...(hasSignupData && {
          department,
          yearOfStudy,
          ...(validUsername ? { username: validUsername } : {}),
        }),
      }),
      oauthCookieOptions(req)
    );

    // 5. Construct Google OAuth 2.0 authorization URL
    const redirectUri = getRedirectUri();
    const rawAllowedDomain = process.env.ALLOWED_EMAIL_DOMAIN || 'college.edu';
    const allowedDomains = rawAllowedDomain
      .toLowerCase()
      .split(',')
      .map((d) => d.trim().replace(/^@/, ''))
      .filter(Boolean);

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      access_type: 'offline',
      prompt: 'select_account',
    });

    // Provide hd hint to Google account chooser only when single specific domain configured
    if (allowedDomains.length === 1 && !allowedDomains[0].includes('*')) {
      params.set('hd', allowedDomains[0]);
    }

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

    // If client requested JSON, return the URL; otherwise redirect browser directly
    if (req.headers.accept?.includes('application/json')) {
      return res.json({ success: true, authUrl });
    }

    return res.redirect(authUrl);
  } catch (error) {
    next(error);
  }
};

/**
 * Handle Google OAuth callback:
 * Exchanges authorization code with PKCE verifier, verifies ID token,
 * enforces domain whitelist and email verification, establishes session.
 * GET /api/auth/google/callback
 */
export const googleAuthCallback = async (req, res) => {
  try {
    const { code, state, error: googleError } = req.query;
    const stateCookie = req.cookies?.[OAUTH_STATE_COOKIE];
    if (!stateCookie) {
      if (await findAuthenticatedUser(req)) return redirectToFrontend(res);
      return redirectToLogin(res, 'auth_state_expired');
    }

    let oauthState;
    try {
      oauthState = decryptOAuthState(stateCookie);
    } catch {
      clearOAuthStateCookie(res, req);
      if (await findAuthenticatedUser(req)) return redirectToFrontend(res);
      return redirectToLogin(res, 'auth_state_expired');
    }

    clearOAuthStateCookie(res, req);

    if (!oauthState.state || typeof state !== 'string' || oauthState.state !== state) {
      if (await findAuthenticatedUser(req)) return redirectToFrontend(res);
      return redirectToLogin(res, 'auth_state_invalid');
    }

    const stateHash = crypto.createHash('sha256').update(state).digest('hex');
    const consumedAttempt = await OAuthAttempt.findOneAndUpdate(
      {
        _id: stateHash,
        bootId: OAUTH_BOOT_ID,
        consumedAt: null,
        expiresAt: { $gt: new Date() },
      },
      { $set: { consumedAt: new Date() } },
      { new: true }
    );
    if (!consumedAttempt) {
      if (await findAuthenticatedUser(req)) {
        return redirectToFrontend(res, oauthState.returnTo);
      }
      return redirectToLogin(res, 'auth_state_expired');
    }

    if (googleError) {
      return redirectToLogin(res, 'AUTH_USER_CANCELLED');
    }
    if (typeof code !== 'string' || !code) {
      return redirectToLogin(res, 'auth_state_invalid');
    }

    // Exchange authorization code + code_verifier for tokens
    const oauthClient = getOAuthClient();
    let tokens;
    try {
      const tokenResponse = await oauthClient.getToken({
        code: String(code),
        codeVerifier: oauthState.codeVerifier,
      });
      tokens = tokenResponse.tokens;
    } catch {
      return redirectToLogin(res, 'AUTH_GOOGLE_EXCHANGE_FAILED');
    }

    if (!tokens?.id_token) {
      return redirectToLogin(res, 'AUTH_SERVER_ERROR');
    }

    // Server-side check 1: Verify ID token signature, audience, and expiry
    let ticket;
    try {
      ticket = await oauthClient.verifyIdToken({
        idToken: tokens.id_token,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
    } catch {
      return redirectToLogin(res, 'AUTH_GOOGLE_VERIFICATION_FAILED');
    }

    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email) {
      return redirectToLogin(res, 'AUTH_SERVER_ERROR');
    }
    const fullName = sanitizePlainText(payload.name || payload.email.split('@')[0]);
    if (fullName.length < 2 || fullName.length > 60) {
      return redirectToLogin(res, 'AUTH_INVALID_PROFILE');
    }

    // Server-side check 2: Require email_verified === true
    if (!payload.email_verified) {
      return redirectToLogin(res, 'AUTH_EMAIL_UNVERIFIED');
    }

    // Server-side check 3: Require email to end with allowed college domain OR be in ADMIN_EMAILS
    const email = payload.email.toLowerCase().trim();
    const rawAllowedDomain = process.env.ALLOWED_EMAIL_DOMAIN || 'college.edu';
    const allowedDomains = rawAllowedDomain
      .toLowerCase()
      .split(',')
      .map((d) => d.trim().replace(/^@/, ''))
      .filter(Boolean);

    // Check Admin Email Whitelist
    const isAdmin = isEmailAdmin(email);

    const isAllowedDomain = allowedDomains.some((d) => email.endsWith(`@${d}`));

    if (!isAllowedDomain && !isAdmin) {
      return redirectToLogin(res, 'AUTH_WRONG_DOMAIN');
    }

    // Account Rules:
    // Match by Google 'sub' (stable ID) first
    let user = await User.findOne({ googleId: payload.sub }).select('+refreshToken');

    if (!user) {
      // Check if email already exists from password signup
      user = await User.findOne({ email }).select('+refreshToken');
      if (user) {
        // Link Google ID to existing verified account
        user.googleId = payload.sub;
        user.emailVerified = true;
        if (!user.avatarUrl && payload.picture) {
          user.avatarUrl = payload.picture;
        }
      } else {
        const newRole = isAdmin ? 'admin' : 'student';
        const department = DEPARTMENTS.includes(oauthState.department)
          ? oauthState.department
          : 'Other';
        const yearOfStudy =
          newRole === 'student'
            ? (STUDY_YEARS.includes(oauthState.yearOfStudy) ? oauthState.yearOfStudy : '1st')
            : '';

        // Create brand new user (Default role: 'student' unless in ADMIN_EMAILS)
        const signupUsernameCheck = oauthState.username
          ? validateUsername(oauthState.username)
          : null;
        const usernameTaken =
          signupUsernameCheck?.valid &&
          (await User.exists({ username: signupUsernameCheck.normalized }));
        if (usernameTaken) {
          return redirectToLogin(res, 'AUTH_USERNAME_TAKEN');
        }

        user = new User({
          name: fullName,
          email,
          googleId: payload.sub,
          avatarUrl: payload.picture || '',
          role: newRole,
          department,
          yearOfStudy,
          ...(signupUsernameCheck?.valid
            ? { username: signupUsernameCheck.normalized }
            : {}),
          status: 'active',
          emailVerified: true,
        });
      }
    }

    // Strictly enforce role: ONLY whitelisted admin emails receive 'admin' role.
    // Non-whitelisted accounts are strictly 'student'.
    if (isAdmin) {
      user.role = 'admin';
    } else if (user.role === 'admin') {
      user.role = 'student';
    }

    // Server-side check: Account suspension check
    if (user.status === 'suspended') {
      return redirectToLogin(res, 'AUTH_ACCOUNT_SUSPENDED');
    }

    // Update avatar if newer from Google
    if (payload.picture && !user.avatarUrl) {
      user.avatarUrl = payload.picture;
    }

    // Generate Session Tokens
    const isRememberMe = Boolean(oauthState.rememberMe);
    const { expiresAt, maxAgeSeconds, remember } = computeSessionLifetime(user.role, isRememberMe);

    // Cheap expired session cleanup
    await Session.deleteMany({
      expiresAt: { $lte: new Date() },
    }).catch(() => {});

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
    const accessToken = generateAccessToken(user, sessionId, jwtLifetimeSeconds);
    const refreshToken = generateRefreshToken(user);

    user.refreshToken = refreshToken;
    await user.save();

    // Set httpOnly, secure, SameSite=Lax session cookies
    setTokenCookies(res, accessToken, refreshToken, req, maxAgeSeconds);

    return redirectToFrontend(res, oauthState.returnTo);
  } catch {
    return redirectToLogin(res, 'AUTH_SERVER_ERROR');
  }
};
