import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { decryptOAuthState, encryptOAuthState } from '../src/utils/oauthState.js';
import { setTokenCookies } from '../src/utils/token.js';
import app from '../src/app.js';

test('OAuth state cookie is encrypted and bound to the current backend boot', () => {
  const key = crypto.randomBytes(32);
  const payload = { state: 'test-state', codeVerifier: 'test-verifier' };
  const cookie = encryptOAuthState(payload, {
    key,
    bootId: 'boot-one',
    now: 1_000,
  });

  assert.deepEqual(decryptOAuthState(cookie, { key, bootId: 'boot-one', now: 2_000 }), {
    ...payload,
    bootId: 'boot-one',
    issuedAt: 1_000,
  });
  assert.throws(
    () => decryptOAuthState(cookie, { key, bootId: 'boot-two', now: 2_000 }),
    /expired/
  );
  assert.throws(
    () => decryptOAuthState(cookie, { key, bootId: 'boot-one', now: 602_000 }),
    /expired/
  );
});

test('OAuth state cookie rejects tampering and incorrect encryption keys', () => {
  const key = crypto.randomBytes(32);
  const cookie = encryptOAuthState(
    { state: 'test-state', codeVerifier: 'test-verifier' },
    { key, bootId: 'boot-one', now: 1_000 }
  );
  const parts = cookie.split('.');
  parts[2] = `${parts[2][0] === 'A' ? 'B' : 'A'}${parts[2].slice(1)}`;

  assert.throws(() =>
    decryptOAuthState(parts.join('.'), {
      key,
      bootId: 'boot-one',
      now: 2_000,
    })
  );
  assert.throws(() =>
    decryptOAuthState(cookie, {
      key: crypto.randomBytes(32),
      bootId: 'boot-one',
      now: 2_000,
    })
  );
});

test('session cookies are httpOnly, SameSite=Lax, and Secure only on HTTPS', () => {
  for (const [secureRequest, expectedSecure] of [
    [false, false],
    [true, true],
  ]) {
    const cookies = [];
    const response = {
      cookie: (name, value, options) => cookies.push({ name, value, options }),
    };

    setTokenCookies(response, 'access-token', 'refresh-token', {
      secure: secureRequest,
      get: () => (secureRequest ? 'https' : 'http'),
    });

    assert.equal(cookies.length, 2);
    for (const cookie of cookies) {
      assert.equal(cookie.options.httpOnly, true);
      assert.equal(cookie.options.sameSite, 'lax');
      assert.equal(cookie.options.secure, expectedSecure);
      assert.equal(cookie.options.path, '/');
    }
  }
});

test('callback with missing state redirects to a one-time expired-state login error', async () => {
  const server = app.listen(0);
  const port = server.address().port;

  try {
    const response = await fetch(
      `http://localhost:${port}/api/auth/google/callback?code=example`,
      { redirect: 'manual' }
    );
    assert.equal(response.status, 302);
    const location = new URL(response.headers.get('location'));
    assert.equal(location.pathname, '/login');
    assert.equal(location.searchParams.get('error'), 'auth_state_expired');
  } finally {
    server.close();
  }
});
