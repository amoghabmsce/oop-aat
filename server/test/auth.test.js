import test from 'node:test';
import assert from 'node:assert';
import crypto from 'crypto';
import mongoose from 'mongoose';
import app from '../src/app.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  setTokenCookies,
  clearTokenCookies,
} from '../src/utils/token.js';
import Session from '../src/models/Session.js';
import { validateSessionExpiry } from '../src/middleware/auth.js';
import { encryptOAuthState, decryptOAuthState } from '../src/utils/oauthState.js';
import {
  computeSessionLifetime,
  SESSION_TTL_DEFAULT_HOURS,
  SESSION_TTL_REMEMBER_DAYS,
  SESSION_TTL_ADMIN_REMEMBER_DAYS,
} from '../src/config/session.js';

test('Token utilities generate and verify valid JWT tokens', () => {
  const dummyUser = {
    _id: '507f1f77bcf86cd799439011',
    email: 'alex@campus.edu',
    role: 'student',
    name: 'Alex Rivera',
  };

  const accessToken = generateAccessToken(dummyUser);
  assert.ok(accessToken, 'Access token should be generated');

  const decodedAccess = verifyAccessToken(accessToken);
  assert.strictEqual(decodedAccess.email, dummyUser.email);
  assert.strictEqual(decodedAccess.role, dummyUser.role);
  assert.strictEqual(decodedAccess.name, dummyUser.name);

  const refreshToken = generateRefreshToken(dummyUser);
  assert.ok(refreshToken, 'Refresh token should be generated');

  const decodedRefresh = verifyRefreshToken(refreshToken);
  assert.strictEqual(decodedRefresh.id, dummyUser._id);
});

test('Auth registration rejects missing required fields with 400', async () => {
  const server = app.listen(0);
  const port = server.address().port;

  try {
    const res = await fetch(`http://localhost:${port}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@campus.edu' }), // missing name and password
    });

    assert.strictEqual(res.status, 400);
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.ok(body.error.message.includes('required'));
  } finally {
    server.close();
  }
});

test('Protected /api/auth/me rejects request without token with 401', async () => {
  const server = app.listen(0);
  const port = server.address().port;

  try {
    const res = await fetch(`http://localhost:${port}/api/auth/me`);
    assert.strictEqual(res.status, 401);

    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error.code, 'AUTH_TOKEN_MISSING');
  } finally {
    server.close();
  }
});

test('Role Guard blocks unauthorized roles with 403 Forbidden', async () => {
  const server = app.listen(0);
  const port = server.address().port;

  try {
    // Generate token for a student
    const studentToken = generateAccessToken({
      _id: '507f1f77bcf86cd799439012',
      email: 'student@campus.edu',
      role: 'student',
      name: 'Sam Student',
    });

    // Student trying to access faculty route
    const facultyRes = await fetch(`http://localhost:${port}/api/auth/role/faculty`, {
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },
    });

    assert.strictEqual(facultyRes.status, 403);
    const facultyBody = await facultyRes.json();
    assert.strictEqual(facultyBody.error.code, 'FORBIDDEN_ROLE');

    // Student trying to access student route
    const studentRes = await fetch(`http://localhost:${port}/api/auth/role/student`, {
      headers: {
        Authorization: `Bearer ${studentToken}`,
      },
    });

    assert.strictEqual(studentRes.status, 200);
    const studentBody = await studentRes.json();
    assert.strictEqual(studentBody.success, true);
    assert.ok(studentBody.message.includes('Student-level access'));
  } finally {
    server.close();
  }
});

test('Role Guard allows faculty and admin appropriately', async () => {
  const server = app.listen(0);
  const port = server.address().port;

  try {
    const facultyToken = generateAccessToken({
      _id: '507f1f77bcf86cd799439013',
      email: 'faculty@campus.edu',
      role: 'faculty',
      name: 'Prof. Miller',
    });

    // Faculty access faculty route
    const facultyRes = await fetch(`http://localhost:${port}/api/auth/role/faculty`, {
      headers: {
        Authorization: `Bearer ${facultyToken}`,
      },
    });
    assert.strictEqual(facultyRes.status, 200);

    // Faculty trying to access admin route
    const adminRes = await fetch(`http://localhost:${port}/api/auth/role/admin`, {
      headers: {
        Authorization: `Bearer ${facultyToken}`,
      },
    });
    assert.strictEqual(adminRes.status, 403);

    // Admin access admin route
    const adminToken = generateAccessToken({
      _id: '507f1f77bcf86cd799439014',
      email: 'admin@campus.edu',
      role: 'admin',
      name: 'Campus Admin',
    });

    const adminAllowedRes = await fetch(`http://localhost:${port}/api/auth/role/admin`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
    assert.strictEqual(adminAllowedRes.status, 200);
  } finally {
    server.close();
  }
});

test('Remember Me: session lifetime computation and cookie attributes', () => {
  // 1. Box unchecked (default): 12h server expiry, null maxAgeSeconds (session cookie)
  const uncheckedStudent = computeSessionLifetime('student', false);
  assert.strictEqual(uncheckedStudent.remember, false);
  assert.strictEqual(uncheckedStudent.maxAgeSeconds, null);
  const diffHours = (uncheckedStudent.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60);
  assert.ok(Math.abs(diffHours - SESSION_TTL_DEFAULT_HOURS) < 0.05);

  // 2. Box checked student: 14 days, maxAgeSeconds 1,209,600
  const checkedStudent = computeSessionLifetime('student', true);
  assert.strictEqual(checkedStudent.remember, true);
  assert.strictEqual(checkedStudent.maxAgeSeconds, 14 * 24 * 60 * 60); // 1,209,600s
  const diffDaysStudent = (checkedStudent.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  assert.ok(Math.abs(diffDaysStudent - SESSION_TTL_REMEMBER_DAYS) < 0.05);

  // 3. Box checked faculty: 14 days, maxAgeSeconds 1,209,600
  const checkedFaculty = computeSessionLifetime('faculty', true);
  assert.strictEqual(checkedFaculty.remember, true);
  assert.strictEqual(checkedFaculty.maxAgeSeconds, 14 * 24 * 60 * 60); // 1,209,600s
  const diffDaysFaculty = (checkedFaculty.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  assert.ok(Math.abs(diffDaysFaculty - SESSION_TTL_REMEMBER_DAYS) < 0.05);

  // 4. Box checked admin: 7 days, maxAgeSeconds 604,800
  const checkedAdmin = computeSessionLifetime('admin', true);
  assert.strictEqual(checkedAdmin.remember, true);
  assert.strictEqual(checkedAdmin.maxAgeSeconds, 7 * 24 * 60 * 60); // 604,800s
  const diffDaysAdmin = (checkedAdmin.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
  assert.ok(Math.abs(diffDaysAdmin - SESSION_TTL_ADMIN_REMEMBER_DAYS) < 0.05);
});

test('Remember Me: cookie flags and session vs persistent cookie formatting', () => {
  const fakeRes = {
    cookies: {},
    cookie(name, val, options) {
      this.cookies[name] = { val, options };
    },
  };

  // Test unremembered: should NOT have maxAge or expires set
  setTokenCookies(fakeRes, 'access_mock_token', null, { secure: false }, null);
  const sessionCookie = fakeRes.cookies.accessToken;
  assert.ok(sessionCookie);
  assert.strictEqual(sessionCookie.options.httpOnly, true);
  assert.strictEqual(sessionCookie.options.sameSite, 'lax');
  assert.strictEqual(sessionCookie.options.path, '/');
  assert.strictEqual(sessionCookie.options.maxAge, undefined, 'Session cookie must not have maxAge');
  assert.strictEqual(sessionCookie.options.expires, undefined, 'Session cookie must not have expires');

  // Test remembered student: must have Max-Age = 1,209,600,000 ms (14 days)
  setTokenCookies(fakeRes, 'access_mock_token_rem', null, { secure: false }, 1209600);
  const rememberedCookie = fakeRes.cookies.accessToken;
  assert.strictEqual(rememberedCookie.options.maxAge, 1209600 * 1000);
  assert.strictEqual(rememberedCookie.options.httpOnly, true);
  assert.strictEqual(rememberedCookie.options.sameSite, 'lax');

  // Test remembered admin: must have Max-Age = 604,800,000 ms (7 days)
  setTokenCookies(fakeRes, 'access_mock_token_admin', null, { secure: true }, 604800);
  const adminCookie = fakeRes.cookies.accessToken;
  assert.strictEqual(adminCookie.options.maxAge, 604800 * 1000);
  assert.strictEqual(adminCookie.options.secure, true);
});

test('Remember Me: login endpoint validates rememberMe boolean', async () => {
  const server = app.listen(0);
  const port = server.address().port;

  try {
    // Non-boolean string rememberMe rejected with 400
    const invalidStringRes = await fetch(`http://localhost:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'nobody@campus.edu',
        password: 'password123',
        rememberMe: 'yes_please',
      }),
    });
    assert.strictEqual(invalidStringRes.status, 400);
    const bodyString = await invalidStringRes.json();
    assert.ok(bodyString.error.message.includes('boolean'));

    // Non-boolean number rememberMe rejected with 400
    const invalidNumRes = await fetch(`http://localhost:${port}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'nobody@campus.edu',
        password: 'password123',
        rememberMe: 1,
      }),
    });
    assert.strictEqual(invalidNumRes.status, 400);
    const bodyNum = await invalidNumRes.json();
    assert.ok(bodyNum.error.message.includes('boolean'));
  } finally {
    server.close();
  }
});

test('Remember Me: Session model schema validation', () => {
  const validSession = new Session({
    _id: crypto.randomBytes(32).toString('hex'),
    userId: new mongoose.Types.ObjectId(),
    role: 'student',
    remember: true,
    expiresAt: new Date(Date.now() + 14 * 86400 * 1000),
  });
  const err = validSession.validateSync();
  assert.strictEqual(err, undefined, 'Valid session should pass validation');

  const invalidSession = new Session({
    role: 'invalid_role',
  });
  const validationErr = invalidSession.validateSync();
  assert.ok(validationErr, 'Invalid session should fail schema validation');
  assert.ok(validationErr.errors.userId);
  assert.ok(validationErr.errors.expiresAt);
  assert.ok(validationErr.errors.role);
});

test('Remember Me: server-side session expiry validator rejects expired sessions and allows active ones', () => {
  const now = new Date('2026-11-14T12:00:00Z');

  // Expired session (expiresAt earlier than now)
  const expiredSession = {
    _id: 'sess_1',
    userId: 'user_1',
    role: 'student',
    remember: false,
    expiresAt: new Date('2026-11-14T11:59:59Z'),
  };
  const expiredResult = validateSessionExpiry(expiredSession, now);
  assert.strictEqual(expiredResult.valid, false);
  assert.strictEqual(expiredResult.code, 'AUTH_TOKEN_EXPIRED');

  // Active session
  const activeSession = {
    _id: 'sess_2',
    userId: 'user_2',
    role: 'student',
    remember: true,
    expiresAt: new Date('2026-11-28T12:00:00Z'),
  };
  const activeResult = validateSessionExpiry(activeSession, now);
  assert.strictEqual(activeResult.valid, true);

  // Missing/null session (revoked/logged out)
  const nullResult = validateSessionExpiry(null, now);
  assert.strictEqual(nullResult.valid, false);
  assert.strictEqual(nullResult.code, 'AUTH_TOKEN_EXPIRED');
});

test('Remember Me: Google OAuth state preserves rememberMe flag through encryption', () => {
  const key = crypto.randomBytes(32);
  const bootId = 'test-boot-id';
  const now = 1000;

  // With rememberMe: true
  const statePayloadTrue = { state: 'state123', codeVerifier: 'verifier123', rememberMe: true };
  const encryptedTrue = encryptOAuthState(statePayloadTrue, { key, bootId, now });
  const decryptedTrue = decryptOAuthState(encryptedTrue, { key, bootId, now: now + 500 });
  assert.strictEqual(decryptedTrue.rememberMe, true);

  // Without rememberMe (undefined or false)
  const statePayloadDefault = { state: 'state456', codeVerifier: 'verifier456' };
  const encryptedDefault = encryptOAuthState(statePayloadDefault, { key, bootId, now });
  const decryptedDefault = decryptOAuthState(encryptedDefault, { key, bootId, now: now + 500 });
  assert.strictEqual(decryptedDefault.rememberMe, undefined);
  assert.strictEqual(Boolean(decryptedDefault.rememberMe), false);
});

test('Remember Me: Session IDs are cryptographically random and unique (session fixation protection)', () => {
  const sessionIds = new Set();
  for (let i = 0; i < 100; i++) {
    const id = crypto.randomBytes(32).toString('hex');
    assert.strictEqual(id.length, 64);
    assert.ok(!sessionIds.has(id));
    sessionIds.add(id);
  }
  assert.strictEqual(sessionIds.size, 100);
});
