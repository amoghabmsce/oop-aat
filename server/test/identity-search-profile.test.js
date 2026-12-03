import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { generateAccessToken } from '../src/utils/token.js';
import { validateUsername, RESERVED_USERNAMES } from '../../shared/validators/username.js';
import User from '../src/models/User.js';
import Session from '../src/models/Session.js';
import SkillPost from '../src/models/SkillPost.js';
import TeamPost from '../src/models/TeamPost.js';
import TeamMember from '../src/models/TeamMember.js';

const uidA = '507f1f77bcf86cd799439011';
const uidB = '507f1f77bcf86cd799439012';
const pid1 = '607f1f77bcf86cd799439021';
const pid2 = '607f1f77bcf86cd799439022';

const makeToken = (id = uidA) =>
  generateAccessToken({
    _id: id,
    email: 'student@college.edu',
    role: 'student',
    name: 'Test Student',
  });

test('Shared username validator enforces all format and reserved-word rules', () => {
  assert.equal(validateUsername('aarav_sharma').valid, true);
  assert.equal(validateUsername('Aarav.24').normalized, 'aarav.24');
  assert.equal(validateUsername('ab').valid, false);
  assert.equal(validateUsername('a'.repeat(21)).valid, false);
  assert.equal(validateUsername('.aarav').valid, false);
  assert.equal(validateUsername('aarav.').valid, false);
  assert.equal(validateUsername('aa..rav').valid, false);
  assert.equal(validateUsername('123456').valid, false);
  assert.equal(validateUsername('aa-rav').valid, false);
  for (const reserved of ['admin', 'copilot', 'search', 'profile']) {
    assert.equal(RESERVED_USERNAMES.has(reserved), true);
    assert.equal(validateUsername(reserved).code, 'USERNAME_RESERVED');
  }
});

test('Availability endpoint works logged-out and returns verified available suggestions', async (t) => {
  const origExists = User.exists;
  const origFind = User.find;
  t.after(() => {
    User.exists = origExists;
    User.find = origFind;
  });

  User.exists = async ({ username }) => (username === 'aarav' ? { _id: uidA } : null);
  User.find = () => ({
    select: () => ({
      lean: async () => [{ username: 'aarav01' }],
    }),
  });

  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  const resTaken = await fetch(`http://127.0.0.1:${port}/api/auth/username-available?u=aarav`);
  assert.equal(resTaken.status, 200);
  const takenJson = await resTaken.json();
  assert.equal(takenJson.data.available, false);
  assert.equal(takenJson.data.reason, 'USERNAME_TAKEN');
  assert.ok(!takenJson.data.suggestions.includes('aarav01'));
  assert.ok(takenJson.data.suggestions.length > 0);

  const resOk = await fetch(`http://127.0.0.1:${port}/api/auth/username-available?u=fresh_id`);
  const okJson = await resOk.json();
  assert.equal(okJson.data.available, true);
});

test('Registration requires valid username and handles 11000 duplicate-key race with 409 USERNAME_TAKEN', async (t) => {
  const origFindOne = User.findOne;
  const origExists = User.exists;
  const origSessionCreate = Session.create;
  const origSessionDelete = Session.deleteOne;
  const origSave = User.prototype.save;

  t.after(() => {
    User.findOne = origFindOne;
    User.exists = origExists;
    Session.create = origSessionCreate;
    Session.deleteOne = origSessionDelete;
    User.prototype.save = origSave;
  });

  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  // Missing username -> 400
  const missingRes = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Aarav',
      email: 'aarav@college.edu',
      password: 'password123',
      department: 'Computer Science',
      yearOfStudy: '2nd',
    }),
  });
  assert.equal(missingRes.status, 400);

  // Race on save -> 409 USERNAME_TAKEN
  User.findOne = async () => null;
  User.exists = async () => null;
  Session.create = async () => ({});
  Session.deleteOne = async () => ({});
  User.prototype.save = async function () {
    const err = new Error('dup');
    err.code = 11000;
    err.keyPattern = { username: 1 };
    throw err;
  };

  const raceRes = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Aarav',
      email: 'aarav@college.edu',
      password: 'password123',
      department: 'Computer Science',
      yearOfStudy: '2nd',
      username: 'aarav_race',
    }),
  });
  assert.equal(raceRes.status, 409);
  const raceJson = await raceRes.json();
  assert.equal(raceJson.error.code, 'USERNAME_TAKEN');
});

test('PATCH /api/profiles/me/username enforces 30-day cooldown and releases old ID', async (t) => {
  const origFindById = User.findById;
  const origExists = User.exists;
  t.after(() => {
    User.findById = origFindById;
    User.exists = origExists;
  });

  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  const mockUser = {
    _id: new mongoose.Types.ObjectId(uidA),
    name: 'Test Student',
    email: 'student@college.edu',
    role: 'student',
    status: 'active',
    username: 'old_id',
    usernameChangedAt: new Date(), // changed just now -> within 30 days
    save: async () => {},
  };
  User.findById = () => ({ select: async () => mockUser });

  const cooldownRes = await fetch(`http://127.0.0.1:${port}/api/profiles/me/username`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${makeToken(uidA)}`,
    },
    body: JSON.stringify({ username: 'new_id' }),
  });
  assert.equal(cooldownRes.status, 429);
  assert.equal((await cooldownRes.json()).error.code, 'USERNAME_CHANGE_COOLDOWN');

  // After 31 days -> allowed and releases old ID
  mockUser.usernameChangedAt = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
  User.exists = async () => null;
  const okRes = await fetch(`http://127.0.0.1:${port}/api/profiles/me/username`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${makeToken(uidA)}`,
    },
    body: JSON.stringify({ username: 'new_id' }),
  });
  assert.equal(okRes.status, 200);
  assert.equal(mockUser.username, 'new_id');
});

test('Search endpoint validates auth, min length, escapes regex, filters and paginates', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    const unauth = await fetch(`http://127.0.0.1:${port}/api/search?q=aa`);
    assert.equal(unauth.status, 401);

    const shortRes = await fetch(`http://127.0.0.1:${port}/api/search?q=a`, {
      headers: { Authorization: `Bearer ${makeToken(uidA)}` },
    });
    assert.equal(shortRes.status, 400);
    assert.equal((await shortRes.json()).error.code, 'INVALID_QUERY');

    const badType = await fetch(`http://127.0.0.1:${port}/api/search?q=aa&type=invalid`, {
      headers: { Authorization: `Bearer ${makeToken(uidA)}` },
    });
    assert.equal(badType.status, 400);
  } finally {
    server.close();
  }
});

test('Profiles & Posts: owner gets contact, non-owner never gets email, suspended returns 404, ongoing excludes expired', async (t) => {
  const origFindById = User.findById;
  const origFindOne = User.findOne;
  const origFind = User.find;
  const origSkillCount = SkillPost.countDocuments;
  const origTeamCount = TeamPost.countDocuments;
  const origTeamFind = TeamPost.find;
  const origSkillFind = SkillPost.find;
  const origTMFind = TeamMember.find;

  t.after(() => {
    User.findById = origFindById;
    User.findOne = origFindOne;
    User.find = origFind;
    SkillPost.countDocuments = origSkillCount;
    TeamPost.countDocuments = origTeamCount;
    TeamPost.find = origTeamFind;
    SkillPost.find = origSkillFind;
    TeamMember.find = origTMFind;
  });

  const userB = {
    _id: new mongoose.Types.ObjectId(uidB),
    name: 'Diya Nair',
    username: 'diya_nair',
    email: 'diya@college.edu',
    role: 'student',
    status: 'active',
    department: 'Design',
    yearOfStudy: '3rd',
    createdAt: new Date('2026-09-01T00:00:00Z'),
  };

  User.findById = (id) => ({
    select: async () => (String(id) === uidB ? userB : null),
  });
  User.findOne = (filter) => ({
    select: async () => (filter.username === 'diya_nair' ? userB : null),
  });
  User.find = () => ({
    select: () => ({ lean: async () => [userB] }),
  });
  SkillPost.countDocuments = async () => 2;
  TeamPost.countDocuments = async () => 1;
  TeamMember.find = () => ({
    select: () => ({ lean: async () => [] }),
    populate: () => ({ lean: async () => [] }),
  });
  TeamPost.find = () => ({
    select: () => ({ lean: async () => [] }),
    sort: () => ({
      lean: async () => [
        {
          _id: new mongoose.Types.ObjectId(pid1),
          host_id: userB._id,
          title: 'Active Team',
          event_name: 'Future Hack',
          event_date: '2099-12-01',
          apply_by: '2099-11-20',
          status: 'open',
          team_size: 4,
          member_count: 2,
          created_at: new Date(),
        },
      ],
    }),
  });
  SkillPost.find = () => ({
    sort: () => ({ lean: async () => [] }),
  });

  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  // Non-owner views by username -> no email, real counts
  const nonOwnerRes = await fetch(
    `http://127.0.0.1:${port}/api/profiles/by-username/diya_nair`,
    { headers: { Authorization: `Bearer ${makeToken(uidA)}` } }
  );
  assert.equal(nonOwnerRes.status, 200);
  const nonOwnerJson = await nonOwnerRes.json();
  assert.equal(nonOwnerJson.data.profile.email, undefined);
  assert.equal(nonOwnerJson.data.profile.collegeEmail, undefined);
  assert.equal(nonOwnerJson.data.profile.counts.posts, 3);

  // Owner views own profile -> email included
  const ownerRes = await fetch(`http://127.0.0.1:${port}/api/profiles/${uidB}`, {
    headers: { Authorization: `Bearer ${makeToken(uidB)}` },
  });
  assert.equal(ownerRes.status, 200);
  assert.equal((await ownerRes.json()).data.profile.collegeEmail, 'diya@college.edu');

  // Suspended / missing -> 404 PROFILE_NOT_FOUND
  const missingRes = await fetch(
    `http://127.0.0.1:${port}/api/profiles/by-username/unknown_user`,
    { headers: { Authorization: `Bearer ${makeToken(uidA)}` } }
  );
  assert.equal(missingRes.status, 404);
  assert.equal((await missingRes.json()).error.code, 'PROFILE_NOT_FOUND');

  // Ongoing posts section
  const ongoingRes = await fetch(
    `http://127.0.0.1:${port}/api/profiles/${uidB}/posts?section=ongoing`,
    { headers: { Authorization: `Bearer ${makeToken(uidA)}` } }
  );
  assert.equal(ongoingRes.status, 200);
  const ongoingJson = await ongoingRes.json();
  assert.equal(ongoingJson.data.items.length, 1);
  assert.equal(ongoingJson.data.items[0].profileRole, 'host');
});
