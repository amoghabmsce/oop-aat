import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import SkillPost, { SKILL_CATEGORIES } from '../src/models/SkillPost.js';
import SkillRequest from '../src/models/SkillRequest.js';
import SkillSession from '../src/models/SkillSession.js';
import { sanitizePerson } from '../src/controllers/skillShareController.js';

test('SkillPost validation enforces type, category, title and tag limits', () => {
  const authorId = new mongoose.Types.ObjectId();

  // Valid post
  const valid = new SkillPost({
    authorId,
    type: 'teach',
    title: 'Intro to React & State Management',
    category: 'Programming',
    tags: ['React', 'JavaScript', 'Frontend'],
    description: 'I can teach component lifecycle and hooks.',
    availability: 'Weekends',
  });
  assert.equal(valid.validateSync(), undefined);

  // Invalid category
  const invalidCat = new SkillPost({
    authorId,
    type: 'teach',
    title: 'Bad Category',
    category: 'NonExistentCategory',
    description: 'Testing',
  });
  const catErr = invalidCat.validateSync();
  assert.ok(catErr.errors.category);

  // More than 5 tags
  const tooManyTags = new SkillPost({
    authorId,
    type: 'learn',
    title: 'Tag limit test',
    category: 'Languages',
    tags: ['A', 'B', 'C', 'D', 'E', 'F'],
    description: 'Testing',
  });
  const tagErr = tooManyTags.validateSync();
  assert.ok(tagErr.errors.tags);

  // Tag length over 24
  const longTag = new SkillPost({
    authorId,
    type: 'learn',
    title: 'Long tag test',
    category: 'Languages',
    tags: ['ThisTagIsWayTooLongAndExceedsTwentyFourCharacters'],
    description: 'Testing',
  });
  assert.ok(longTag.validateSync().errors.tags);
});

test('SkillRequest snapshots postTitle and enforces pending status default', () => {
  const fromId = new mongoose.Types.ObjectId();
  const toId = new mongoose.Types.ObjectId();
  const postId = new mongoose.Types.ObjectId();

  const req = new SkillRequest({
    postId,
    postTitle: 'Original Post Title',
    fromId,
    toId,
    message: 'Hey, would love to learn from you!',
  });

  assert.equal(req.status, 'pending');
  assert.equal(req.postTitle, 'Original Post Title');
  assert.equal(req.validateSync(), undefined);

  // Required postTitle
  const missingTitle = new SkillRequest({
    fromId,
    toId,
  });
  assert.ok(missingTitle.validateSync().errors.postTitle);
});

test('SkillSession derives virtual completed status after endAt passes', () => {
  const requestId = new mongoose.Types.ObjectId();
  const createdBy = new mongoose.Types.ObjectId();

  const pastStart = new Date(Date.now() - 3600000);
  const pastEnd = new Date(Date.now() - 1800000);

  const pastSession = new SkillSession({
    requestId,
    title: 'Past Review Session',
    startAt: pastStart,
    endAt: pastEnd,
    place: 'Library 3rd Floor',
    status: 'upcoming',
    createdBy,
  });

  assert.equal(pastSession.completed, true);

  // Cancelled session is not marked completed
  pastSession.status = 'cancelled';
  assert.equal(pastSession.completed, false);
});

test('Person serialization strictly strips email, phone, and private information', () => {
  const rawUser = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Maya Patel',
    department: 'Computer Science',
    yearOfStudy: '3rd',
    avatarUrl: 'https://example.com/avatar.jpg',
    email: 'maya@college.edu',
    phone: '+919876543210',
    password: 'secret_hash_value',
    refreshToken: 'secret_jwt_token',
  };

  const person = sanitizePerson(rawUser);

  assert.equal(person.id, rawUser._id.toString());
  assert.equal(person.name, 'Maya Patel');
  assert.equal(person.department, 'Computer Science');
  assert.equal(person.year, '3rd');
  assert.equal(person.avatar, 'https://example.com/avatar.jpg');

  assert.equal(person.email, undefined);
  assert.equal(person.phone, undefined);
  assert.equal(person.password, undefined);
  assert.equal(person.refreshToken, undefined);
});

test('Explore parameters validation logic accepts only whitelisted query params', () => {
  const allowed = new Set(['q', 'category', 'type']);
  const queryValid = { q: 'react', category: 'Programming', type: 'teach' };
  const queryInvalid = { q: 'react', invalidParam: 'hack' };

  assert.ok(Object.keys(queryValid).every((k) => allowed.has(k)));
  assert.ok(!Object.keys(queryInvalid).every((k) => allowed.has(k)));
});

test('skills endpoints require authentication', async () => {
  const { default: app } = await import('../src/app.js');
  const server = app.listen(0);
  const port = server.address().port;

  try {
    const postsRes = await fetch(`http://localhost:${port}/api/skills/posts`);
    assert.equal(postsRes.status, 401);

    const postCreateRes = await fetch(`http://localhost:${port}/api/skills/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(postCreateRes.status, 401);

    const reqsRes = await fetch(`http://localhost:${port}/api/skills/requests`);
    assert.equal(reqsRes.status, 401);

    const countRes = await fetch(`http://localhost:${port}/api/skills/requests/pending-count`);
    assert.equal(countRes.status, 401);

    const sessionsRes = await fetch(`http://localhost:${port}/api/skills/sessions/upcoming`);
    assert.equal(sessionsRes.status, 401);
  } finally {
    server.close();
  }
});

test('skills endpoints validate query and body schemas strictly', async () => {
  const { default: app } = await import('../src/app.js');
  const { generateAccessToken } = await import('../src/utils/token.js');
  const server = app.listen(0);
  const port = server.address().port;
  const token = generateAccessToken({
    _id: new mongoose.Types.ObjectId().toString(),
    email: 'test@college.edu',
    role: 'student',
    name: 'Test Student',
  });

  try {
    // Unsupported query parameter
    const queryRes = await fetch(`http://localhost:${port}/api/skills/posts?unknownParam=xyz`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(queryRes.status, 400);
    const queryJson = await queryRes.json();
    assert.equal(queryJson.error?.code || queryJson.code, 'INVALID_QUERY');

    // Unknown field in create post payload
    const unknownFieldRes = await fetch(`http://localhost:${port}/api/skills/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        type: 'teach',
        title: 'Learn Git',
        category: 'Programming',
        extraField: 'not allowed',
      }),
    });
    assert.equal(unknownFieldRes.status, 400);
    const unknownFieldJson = await unknownFieldRes.json();
    assert.equal(unknownFieldJson.error?.code || unknownFieldJson.code, 'UNKNOWN_FIELDS');

    // Invalid category
    const catRes = await fetch(`http://localhost:${port}/api/skills/posts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        type: 'teach',
        title: 'Learn Cooking',
        category: 'Cooking', // Not in SKILL_CATEGORIES
      }),
    });
    assert.equal(catRes.status, 400);
    const catJson = await catRes.json();
    assert.equal(catJson.error?.code || catJson.code, 'INVALID_CATEGORY');
  } finally {
    server.close();
  }
});
