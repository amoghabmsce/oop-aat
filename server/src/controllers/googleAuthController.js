import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import {
  generateAccessToken,
  generateRefreshToken,
  setTokenCookies,
} from '../utils/token.js';
import { isEmailAdmin } from '../utils/adminCheck.js';

const getRedirectUri = () => {
  return (
    process.env.GOOGLE_REDIRECT_URI ||
    `${process.env.CLIENT_URL || 'http://localhost:5173'}/auth/google/callback`
  );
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

    // 2. Generate PKCE code_verifier (high-entropy cryptographic random string)
    const codeVerifier = crypto.randomBytes(32).toString('base64url');

    // 3. Derive PKCE code_challenge (SHA-256 base64url)
    const codeChallenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    // 4. Store state and code_verifier in a short-lived, httpOnly cookie
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('oauth_state_pkce', JSON.stringify({ state, codeVerifier }), {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: 10 * 60 * 1000, // 10 minutes
      path: '/',
    });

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

    // Check if user cancelled consent at Google screen
    if (googleError === 'access_denied' || googleError) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'AUTH_USER_CANCELLED',
          message: 'Sign in was cancelled.',
        },
      });
    }

    // Verify required params
    if (!code || !state) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'AUTH_INVALID_STATE',
          message: 'Missing authorization code or state parameter.',
        },
      });
    }

    // Retrieve and validate PKCE state from httpOnly cookie
    const stateCookie = req.cookies.oauth_state_pkce;
    if (!stateCookie) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'AUTH_INVALID_STATE',
          message: 'Missing or expired authentication state session. Please try again.',
        },
      });
    }

    let savedState, codeVerifier;
    try {
      const parsed =
        typeof stateCookie === 'string' ? JSON.parse(stateCookie) : stateCookie;
      savedState = parsed.state;
      codeVerifier = parsed.codeVerifier;
    } catch {
      return res.status(400).json({
        success: false,
        error: {
          code: 'AUTH_INVALID_STATE',
          message: 'Malformed authentication session state.',
        },
      });
    }

    // Clear state cookie now that it has been used (one-time use)
    res.clearCookie('oauth_state_pkce', { path: '/' });

    if (!savedState || savedState !== state) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'AUTH_INVALID_STATE',
          message: 'Invalid state parameter. Possible CSRF attack detected.',
        },
      });
    }

    // Exchange authorization code + code_verifier for tokens
    const oauthClient = getOAuthClient();
    let tokens;
    try {
      const tokenResponse = await oauthClient.getToken({
        code: String(code),
        codeVerifier,
      });
      tokens = tokenResponse.tokens;
    } catch (exchangeErr) {
      console.error('[Google OAuth] Token exchange error:', exchangeErr.message);
      return res.status(400).json({
        success: false,
        error: {
          code: 'AUTH_INVALID_STATE',
          message: 'Authorization code exchange failed or expired.',
        },
      });
    }

    if (!tokens?.id_token) {
      return res.status(500).json({
        success: false,
        error: {
          code: 'AUTH_SERVER_ERROR',
          message: 'Failed to retrieve ID token from Google.',
        },
      });
    }

    // Server-side check 1: Verify ID token signature, audience, and expiry
    let ticket;
    try {
      ticket = await oauthClient.verifyIdToken({
        idToken: tokens.id_token,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
    } catch (verifyErr) {
      console.error('[Google OAuth] Token verification failed:', verifyErr.message);
      return res.status(401).json({
        success: false,
        error: {
          code: 'AUTH_INVALID_STATE',
          message: 'Google ID token verification failed.',
        },
      });
    }

    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'AUTH_SERVER_ERROR',
          message: 'Incomplete user profile received from Google.',
        },
      });
    }

    // Server-side check 2: Require email_verified === true
    if (!payload.email_verified) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'AUTH_EMAIL_UNVERIFIED',
          message: 'Your Google email address is not verified.',
        },
      });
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
      return res.status(403).json({
        success: false,
        error: {
          code: 'AUTH_WRONG_DOMAIN',
          message: `Only accounts with @${allowedDomains.join(' or @')} are permitted.`,
        },
      });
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
        // Create brand new user (Default role: 'student' unless in ADMIN_EMAILS)
        user = new User({
          name: payload.name || email.split('@')[0],
          email,
          googleId: payload.sub,
          avatarUrl: payload.picture || '',
          role: isAdmin ? 'admin' : 'student',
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
      return res.status(403).json({
        success: false,
        error: {
          code: 'AUTH_ACCOUNT_SUSPENDED',
          message:
            'This account has been suspended. Please contact campus administration.',
        },
      });
    }

    // Update avatar if newer from Google
    if (payload.picture && !user.avatarUrl) {
      user.avatarUrl = payload.picture;
    }

    // Generate Session Tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    user.refreshToken = refreshToken;
    await user.save();

    // Set httpOnly, secure, SameSite=Lax session cookies
    setTokenCookies(res, accessToken, refreshToken);

    return res.json({
      success: true,
      data: {
        user: user.toJSON(),
        accessToken,
      },
    });
  } catch (error) {
    console.error('[Google OAuth Error]:', error);
    return res.status(500).json({
      success: false,
      error: {
        code: 'AUTH_SERVER_ERROR',
        message: 'Authentication service temporarily unavailable.',
      },
    });
  }
};
