import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { generateAccessToken } from '../src/utils/token.js';
import { validateProfileUpdate } from '../src/utils/profileValidation.js';
import { matchesAllowedEmailDomain } from '../src/utils/emailDomain.js';

test('college email domain matching uses the configured allowlist', () => {
  assert.equal(
    matchesAllowedEmailDomain('member@college.edu', 'college.edu,bmsce.ac.in'),
    true
  );
  assert.equal(
    matchesAllowedEmailDomain('member@bmsce.ac.in', 'college.edu,bmsce.ac.in'),
    true
  );
  assert.equal(matchesAllowedEmailDomain('member@sub.college.edu', 'college.edu'), false);
  assert.equal(matchesAllowedEmailDomain('member@example.com', 'college.edu'), false);
});

test('profile updates ignore system and unknown fields', () => {
  const updates = validateProfileUpdate({
    fullName: '  Taylor Chen  ',
    role: 'admin',
    email: 'attacker@example.com',
    status: 'suspended',
    postCount: 900,
    unknownField: 'ignored',
  });

  assert.deepEqual(updates, { name: 'Taylor Chen' });
});

test('profile validation enforces username, text lengths, and tag limits', () => {
  assert.throws(
    () => validateProfileUpdate({ username: 'bad..id' }),
    (error) => error.field === 'username'
  );
  assert.throws(
    () => validateProfileUpdate({ headline: 'x'.repeat(81) }),
    (error) => error.field === 'headline'
  );
  assert.throws(
    () => validateProfileUpdate({ interests: Array(11).fill('tag') }),
    (error) => error.field === 'interests'
  );
  assert.throws(
    () => validateProfileUpdate({ department: '' }),
    (error) => error.field === 'department'
  );
  assert.throws(
    () => validateProfileUpdate({ yearOfStudy: '' }, 'student'),
    (error) => error.field === 'yearOfStudy'
  );
  assert.deepEqual(validateProfileUpdate({ yearOfStudy: 'not-a-year' }, 'faculty'), {});
});

test('profile text is plain text and duplicate tags are removed case-insensitively', () => {
  const updates = validateProfileUpdate({
    fullName: '<b>Taylor Chen</b>',
    interests: ['Python', 'python', '<em>Design</em>'],
  });

  assert.equal(updates.name, 'Taylor Chen');
  assert.deepEqual(updates.interests, ['Python', 'Design']);
});

test('profile endpoints require authentication and do not expose another-user writes', async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const userToken = generateAccessToken({
    _id: '507f1f77bcf86cd799439011',
    email: 'member@college.edu',
    role: 'student',
    name: 'Campus Member',
  });

  try {
    const readResponse = await fetch(`http://localhost:${port}/api/profiles/me`);
    assert.equal(readResponse.status, 401);

    const updateResponse = await fetch(
      `http://localhost:${port}/api/profiles/507f1f77bcf86cd799439012`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${userToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ fullName: 'Changed by another user' }),
      }
    );
    assert.equal(updateResponse.status, 404);
  } finally {
    server.close();
  }
});

test('password sign-up requires student year and listed department before database access', async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const url = `http://localhost:${port}/api/auth/register`;

  try {
    const missingDepartment = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Taylor Chen',
        email: 'taylor@college.edu',
        password: 'secure-password',
        yearOfStudy: '2nd',
      }),
    });
    assert.equal(missingDepartment.status, 400);

    const missingYear = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Taylor Chen',
        email: 'taylor@college.edu',
        password: 'secure-password',
        department: 'Computer Science',
      }),
    });
    assert.equal(missingYear.status, 400);
    const responseBody = await missingYear.json();
    assert.equal(responseBody.error.field, 'yearOfStudy');
  } finally {
    server.close();
  }
});
