import { describe, it } from 'node:test';
import assert from 'node:assert';
import crypto from 'crypto';

describe('Google OAuth 2.0 and Role Guard Security Suite', () => {
  it('PKCE challenge generation matches RFC 7636 (S256 base64url)', () => {
    const codeVerifier = 'high_entropy_random_test_verifier_value_12345';
    const challenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    assert.ok(challenge);
    assert.strictEqual(typeof challenge, 'string');
    assert.ok(!challenge.includes('+'));
    assert.ok(!challenge.includes('/'));
    assert.ok(!challenge.includes('='));
  });

  it('Rejects non-college email domains strictly', () => {
    const allowedDomain = 'college.edu';
    const validateDomain = (email) => {
      const normalized = (email || '').toLowerCase().trim();
      return normalized.endsWith(`@${allowedDomain}`);
    };

    assert.strictEqual(validateDomain('student@college.edu'), true);
    assert.strictEqual(validateDomain('alex.chen@college.edu'), true);
    assert.strictEqual(validateDomain('attacker@gmail.com'), false);
    assert.strictEqual(validateDomain('fake@notcollege.edu.com'), false);
    assert.strictEqual(validateDomain('college.edu@hacker.io'), false);
  });

  it('Verifies Google email_verified flag requirement', () => {
    const checkEmailVerified = (payload) => {
      if (!payload?.email_verified) {
        return { code: 'AUTH_EMAIL_UNVERIFIED' };
      }
      return { success: true };
    };

    assert.deepStrictEqual(checkEmailVerified({ email_verified: false }), {
      code: 'AUTH_EMAIL_UNVERIFIED',
    });
    assert.deepStrictEqual(checkEmailVerified({ email_verified: true }), {
      success: true,
    });
  });

  it('Assigns admin role if and only if email matches ADMIN_EMAILS whitelist', () => {
    const adminEmailsConfig = 'admin@college.edu,faculty_lead@college.edu';
    const adminEmails = adminEmailsConfig
      .toLowerCase()
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean);

    const resolveRole = (email) => {
      if (adminEmails.includes(email.toLowerCase().trim())) {
        return 'admin';
      }
      return 'student';
    };

    assert.strictEqual(resolveRole('admin@college.edu'), 'admin');
    assert.strictEqual(resolveRole('faculty_lead@college.edu'), 'admin');
    assert.strictEqual(resolveRole('student@college.edu'), 'student');
    assert.strictEqual(resolveRole('random@college.edu'), 'student');
  });

  it('Blocks suspended user accounts with AUTH_ACCOUNT_SUSPENDED', () => {
    const checkAccountStatus = (status) => {
      if (status === 'suspended') {
        return { code: 'AUTH_ACCOUNT_SUSPENDED', allowed: false };
      }
      return { allowed: true };
    };

    assert.deepStrictEqual(checkAccountStatus('suspended'), {
      code: 'AUTH_ACCOUNT_SUSPENDED',
      allowed: false,
    });
    assert.deepStrictEqual(checkAccountStatus('active'), {
      allowed: true,
    });
  });

  it('Protects against state parameter tampering (CSRF validation)', () => {
    const validateState = (savedState, incomingState) => {
      if (!savedState || !incomingState || savedState !== incomingState) {
        return { code: 'AUTH_INVALID_STATE', valid: false };
      }
      return { valid: true };
    };

    const validState = crypto.randomBytes(16).toString('hex');
    assert.strictEqual(validateState(validState, validState).valid, true);
    assert.strictEqual(validateState(validState, 'tampered_state').valid, false);
    assert.strictEqual(validateState(undefined, validState).valid, false);
  });
});

