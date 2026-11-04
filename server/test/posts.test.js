import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { generateAccessToken } from '../src/utils/token.js';
import {
  decodeCursor,
  encodeCursor,
  getQueryOptions,
  makeFilter,
} from '../src/controllers/postController.js';

const validId = '507f1f77bcf86cd799439011';

test('feed query validates type and caps limit at 20', () => {
  assert.throws(() => getQueryOptions({ type: 'admin' }), { statusCode: 400 });
  assert.equal(getQueryOptions({ type: 'team_request', limit: '100' }).limit, 20);
  assert.equal(getQueryOptions({}).limit, 10);
});

test('cursor pagination uses createdAt and id as a stable descending boundary', () => {
  const createdAt = new Date('2026-10-31T12:00:00.000Z');
  const cursor = encodeCursor({ createdAt, _id: validId });
  const decoded = decodeCursor(cursor);
  const filter = makeFilter({ type: undefined, cursor: decoded, countOnly: false });

  assert.equal(decoded.createdAt.toISOString(), createdAt.toISOString());
  assert.deepEqual(filter.$or, [
    { createdAt: { $lt: createdAt } },
    { createdAt, _id: { $lt: decoded.id } },
  ]);
  assert.throws(() => decodeCursor('not-a-cursor'), { statusCode: 400 });
});

test('count-only filter includes posts newer than cursor or timestamp', () => {
  const createdAt = new Date('2026-10-31T12:00:00.000Z');
  const cursor = decodeCursor(
    encodeCursor({ createdAt, _id: validId })
  );
  const cursorFilter = makeFilter({ cursor, countOnly: true });
  const since = new Date('2026-10-30T12:00:00.000Z');
  const sinceFilter = makeFilter({ cursor: null, since, countOnly: true });

  assert.deepEqual(cursorFilter.$or, [
    { createdAt: { $gt: createdAt } },
    { createdAt, _id: { $gt: cursor.id } },
  ]);
  assert.deepEqual(sinceFilter, { createdAt: { $gt: since } });
});

test('posts API requires authentication and rejects invalid type before database access', async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const token = generateAccessToken({
    _id: validId,
    email: 'member@college.edu',
    role: 'student',
    name: 'Campus Member',
  });

  try {
    const unauthenticated = await fetch(`http://localhost:${port}/api/posts`);
    assert.equal(unauthenticated.status, 401);

    const invalidType = await fetch(`http://localhost:${port}/api/posts?type=invalid`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(invalidType.status, 400);
  } finally {
    server.close();
  }
});
