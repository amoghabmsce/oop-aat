import test from 'node:test';
import assert from 'node:assert';
import app from '../src/app.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../src/utils/token.js';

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
