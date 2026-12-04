import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { generateAccessToken } from '../src/utils/token.js';
import TeamPost from '../src/models/TeamPost.js';
import TeamMember from '../src/models/TeamMember.js';
import SkillPost from '../src/models/SkillPost.js';
import SkillRequest from '../src/models/SkillRequest.js';
import User from '../src/models/User.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const uidHost = '507f1f77bcf86cd799439011';
const uidUser = '507f1f77bcf86cd799439012';
const postId = '607f1f77bcf86cd799439021';
const skillPostId = '607f1f77bcf86cd799439022';

const makeToken = (id = uidUser) =>
  generateAccessToken({
    _id: id,
    email: 'student@college.edu',
    role: 'student',
    name: 'Test Student',
  });

test('Gate B: TeamPost requestToJoin rejects host, closed, expired, full, and duplicate rows', async (t) => {
  const origFindById = TeamPost.findById;
  const origCountDocuments = TeamMember.countDocuments;
  const origFindOne = TeamMember.findOne;
  const origFind = TeamMember.find;
  t.after(() => {
    TeamPost.findById = origFindById;
    TeamMember.countDocuments = origCountDocuments;
    TeamMember.findOne = origFindOne;
    TeamMember.find = origFind;
  });

  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  // 1. Host cannot apply
  TeamPost.findById = async () => ({
    _id: postId,
    host_id: uidHost,
    status: 'open',
    team_size: 4,
    apply_by: '2099-12-31',
  });
  let res = await fetch(`http://127.0.0.1:${port}/api/teammates/${postId}/join`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken(uidHost)}` },
  });
  assert.equal(res.status, 403);
  let json = await res.json();
  assert.equal(json.error?.code, 'FORBIDDEN');

  // 2. Closed listing
  TeamPost.findById = async () => ({
    _id: postId,
    host_id: uidHost,
    status: 'closed',
    team_size: 4,
    apply_by: '2099-12-31',
  });
  res = await fetch(`http://127.0.0.1:${port}/api/teammates/${postId}/join`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken(uidUser)}` },
  });
  assert.equal(res.status, 400);
  json = await res.json();
  assert.equal(json.error?.code, 'CLOSED');

  // 3. Expired listing
  TeamPost.findById = async () => ({
    _id: postId,
    host_id: uidHost,
    status: 'open',
    team_size: 4,
    apply_by: '2020-01-01',
  });
  res = await fetch(`http://127.0.0.1:${port}/api/teammates/${postId}/join`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken(uidUser)}` },
  });
  assert.equal(res.status, 400);
  json = await res.json();
  assert.equal(json.error?.code, 'CLOSED');

  // 4. Full team
  TeamPost.findById = async () => ({
    _id: postId,
    host_id: uidHost,
    status: 'open',
    team_size: 2,
    apply_by: '2099-12-31',
  });
  TeamMember.find = async () => [
    { user_id: uidHost, status: 'member' },
    { user_id: '507f1f77bcf86cd799439099', status: 'member' },
  ];
  res = await fetch(`http://127.0.0.1:${port}/api/teammates/${postId}/join`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${makeToken(uidUser)}` },
  });
  assert.equal(res.status, 400);
  json = await res.json();
  assert.equal(json.error?.code, 'FULL');

  // 5. Existing member / pending / declined row -> DUPLICATE
  TeamPost.findById = async () => ({
    _id: postId,
    host_id: uidHost,
    status: 'open',
    team_size: 4,
    apply_by: '2099-12-31',
  });
  for (const status of ['member', 'pending', 'declined']) {
    TeamMember.find = async () => [
      { user_id: uidHost, status: 'member' },
      { user_id: uidUser, status },
    ];
    res = await fetch(`http://127.0.0.1:${port}/api/teammates/${postId}/join`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${makeToken(uidUser)}` },
    });
    assert.equal(res.status, 400);
    json = await res.json();
    assert.equal(json.error?.code, 'DUPLICATE');
  }
});

test('Gate B: SkillShare createSkillRequest rejects self-request with 403 FORBIDDEN', async (t) => {
  const origFindById = SkillPost.findById;
  t.after(() => {
    SkillPost.findById = origFindById;
  });

  SkillPost.findById = async () => ({
    _id: skillPostId,
    authorId: new mongoose.Types.ObjectId(uidHost),
    status: 'open',
  });

  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  const res = await fetch(`http://127.0.0.1:${port}/api/skills/requests`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken(uidHost)}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ postId: skillPostId, message: 'Self request test' }),
  });
  assert.equal(res.status, 403);
  const json = await res.json();
  assert.equal(json.error?.code, 'FORBIDDEN');
});

test('Gate B: setStatus closes legacy TeamPost via updateOne without full-document validation', async (t) => {
  const origFindById = TeamPost.findById;
  const origUpdateOne = TeamPost.updateOne;
  t.after(() => {
    TeamPost.findById = origFindById;
    TeamPost.updateOne = origUpdateOne;
  });

  let updatedArgs = null;
  // Simulate a legacy TeamPost with non-enum category/event_mode and a failing save() if ever called
  TeamPost.findById = async () => ({
    _id: postId,
    host_id: uidHost,
    status: 'open',
    category: 'Hackathon Team',
    event_mode: 'Offline',
    roles: ['Frontend'],
    apply_by: '2099-12-31',
    save: async () => {
      throw new Error('TeamPost validation failed: category: `Hackathon Team` is not a valid enum value');
    },
  });
  TeamPost.updateOne = async (filter, update) => {
    updatedArgs = { filter, update };
    return { acknowledged: true, modifiedCount: 1 };
  };

  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  const res = await fetch(`http://127.0.0.1:${port}/api/teammates/${postId}/status`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${makeToken(uidHost)}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status: 'closed' }),
  });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.data.status, 'closed');
  assert.deepEqual(updatedArgs, {
    filter: { _id: postId },
    update: { $set: { status: 'closed' } },
  });
});

test('Gate B: errorHandler never leaks raw Mongoose ValidationError or 500 DB text', () => {
  const makeRes = () => {
    const out = { statusCode: 200, body: null };
    return {
      out,
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      },
    };
  };

  const valErr = new Error('TeamPost validation failed: category: `Hackathon Team` is not a valid enum value');
  valErr.name = 'ValidationError';
  const res1 = makeRes();
  errorHandler(valErr, {}, res1, () => {});
  assert.equal(res1.out.statusCode, 400);
  assert.equal(res1.out.body.error.code, 'VALIDATION_ERROR');
  assert.equal(res1.out.body.error.message.includes('ValidationError'), false);
  assert.equal(res1.out.body.error.message.includes('enum value'), false);

  const dbErr = new Error('MongoServerSelectionError: secret-internal-host:27017');
  const res2 = makeRes();
  errorHandler(dbErr, {}, res2, () => {});
  assert.equal(res2.out.statusCode, 500);
  assert.equal(res2.out.body.error.message, 'Something went wrong on our end. Please try again.');
  assert.equal(res2.out.body.error.message.includes('secret-internal-host'), false);
});

test('Gate C: Non-owner profile response includes public fields and omits email/collegeEmail', async (t) => {
  const origFindById = User.findById;
  const origSkillCount = SkillPost.countDocuments;
  const origTeamCount = TeamPost.countDocuments;
  const origTeamFind = TeamPost.find;
  const origTMFind = TeamMember.find;
  t.after(() => {
    User.findById = origFindById;
    SkillPost.countDocuments = origSkillCount;
    TeamPost.countDocuments = origTeamCount;
    TeamPost.find = origTeamFind;
    TeamMember.find = origTMFind;
  });

  const targetUser = {
    _id: new mongoose.Types.ObjectId(uidHost),
    name: 'Aarav Sharma',
    username: 'aarav_sharma',
    email: 'aarav@college.edu',
    role: 'student',
    status: 'active',
    department: 'CSE',
    yearOfStudy: '3rd',
    headline: 'Building ML tools',
    bio: 'Always up for hackathons.',
    location: 'Hostel B',
    pronouns: 'he/him',
    interests: ['AI', 'Systems'],
    availabilityStatus: 'open_to_teams',
    skillsITeach: ['Python'],
    skillsIWantToLearn: ['Rust'],
    createdAt: new Date('2026-09-01T00:00:00Z'),
  };

  User.findById = () => ({
    select: async () => targetUser,
  });
  SkillPost.countDocuments = async () => 1;
  TeamPost.countDocuments = async () => 2;
  TeamPost.find = () => ({
    select: () => ({ lean: async () => [] }),
  });
  TeamMember.find = () => ({
    select: () => ({ lean: async () => [] }),
  });

  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  const res = await fetch(`http://127.0.0.1:${port}/api/profiles/${uidHost}`, {
    headers: { Authorization: `Bearer ${makeToken(uidUser)}` },
  });
  assert.equal(res.status, 200);
  const { profile } = (await res.json()).data;

  assert.equal(profile.username, 'aarav_sharma');
  assert.equal(profile.headline, 'Building ML tools');
  assert.equal(profile.bio, 'Always up for hackathons.');
  assert.equal(profile.location, 'Hostel B');
  assert.equal(profile.pronouns, 'he/him');
  assert.deepEqual(profile.interests, ['AI', 'Systems']);
  assert.equal(profile.availabilityStatus, 'open_to_teams');
  assert.deepEqual(profile.skillsITeach, ['Python']);
  assert.deepEqual(profile.skillsIWantToLearn, ['Rust']);
  assert.equal(profile.email, undefined);
  assert.equal(profile.collegeEmail, undefined);
});

test('Gate E: Search normalizes @username, uppercase, prefix, name without username, and excludes suspended/email', async (t) => {
  const readyDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
  const origUserFind = User.find;
  const origSkillFind = SkillPost.find;
  const origTeamFind = TeamPost.find;
  t.after(() => {
    if (readyDesc) Object.defineProperty(mongoose.connection, 'readyState', readyDesc);
    else delete mongoose.connection.readyState;
    User.find = origUserFind;
    SkillPost.find = origSkillFind;
    TeamPost.find = origTeamFind;
  });
  Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

  const allUsers = [
    {
      _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439031'),
      name: 'Krish Mehta',
      nameLower: 'krish mehta',
      username: 'krish',
      email: 'krish@college.edu',
      status: 'active',
      department: 'CSE',
      yearOfStudy: '2nd',
    },
    {
      _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439032'),
      name: 'Krishika Rao',
      nameLower: 'krishika rao',
      email: 'krishika@college.edu', // no username
      status: 'active',
      department: 'ECE',
      yearOfStudy: '3rd',
    },
    {
      _id: new mongoose.Types.ObjectId('507f1f77bcf86cd799439033'),
      name: 'Suspended Krish',
      nameLower: 'suspended krish',
      username: 'krish_susp',
      email: 'susp@college.edu',
      status: 'suspended',
    },
  ];

  // Simulate Mongo filter evaluation
  User.find = (filter) => ({
    select: () => ({
      limit: () => ({
        lean: async () => {
          return allUsers.filter((u) => {
            if (filter.status && u.status !== filter.status) return false;
            if (!filter.$or) return true;
            return filter.$or.some((cond) => {
              if (cond.username instanceof RegExp) return u.username && cond.username.test(u.username);
              if (cond.nameLower instanceof RegExp) return u.nameLower && cond.nameLower.test(u.nameLower);
              if (cond.name instanceof RegExp) return u.name && cond.name.test(u.name);
              return false;
            });
          });
        },
      }),
    }),
  });
  SkillPost.find = () => ({ sort: () => ({ limit: () => ({ populate: () => ({ lean: async () => [] }) }) }) });
  TeamPost.find = () => ({ sort: () => ({ limit: () => ({ populate: () => ({ lean: async () => [] }) }) }) });

  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  for (const q of ['@krish', 'KRISH', 'kri']) {
    const res = await fetch(
      `http://127.0.0.1:${port}/api/search?q=${encodeURIComponent(q)}&type=people`,
      { headers: { Authorization: `Bearer ${makeToken(uidUser)}` } }
    );
    assert.equal(res.status, 200);
    const { people } = (await res.json()).data;
    assert.equal(people.length, 2);
    assert.equal(people[0].username, 'krish'); // exact/prefix ranked first
    assert.equal(people[1].name, 'Krishika Rao'); // user without username still searchable by name
    assert.equal(people.some((p) => p.name === 'Suspended Krish'), false);
    assert.equal(people[0].email, undefined);
  }

  // Searching email domain/prefix that does not match name/username returns 0
  const emailRes = await fetch(
    `http://127.0.0.1:${port}/api/search?q=${encodeURIComponent('college.edu')}&type=people`,
    { headers: { Authorization: `Bearer ${makeToken(uidUser)}` } }
  );
  assert.equal(emailRes.status, 200);
  assert.equal((await emailRes.json()).data.people.length, 0);
});

test('Gate E: GET /api/search/suggestions returns up to 6 people with reason, 4 open skills, and 4 open teams', async (t) => {
  const readyDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
  const origUserFind = User.find;
  const origSkillFind = SkillPost.find;
  const origTeamFind = TeamPost.find;
  t.after(() => {
    if (readyDesc) Object.defineProperty(mongoose.connection, 'readyState', readyDesc);
    else delete mongoose.connection.readyState;
    User.find = origUserFind;
    SkillPost.find = origSkillFind;
    TeamPost.find = origTeamFind;
  });
  Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

  const sampleUsers = Array.from({ length: 8 }, (_, idx) => ({
    _id: new mongoose.Types.ObjectId(`507f1f77bcf86cd79943910${idx}`),
    name: `Student ${idx}`,
    username: `student_${idx}`,
    email: `s${idx}@college.edu`,
    status: 'active',
    department: idx === 0 ? 'CSE' : 'ECE',
    yearOfStudy: '2nd',
    createdAt: new Date(`2026-10-0${idx + 1}T00:00:00Z`),
  }));

  User.find = () => ({
    select: () => ({
      limit: () => ({
        lean: async () => sampleUsers,
      }),
    }),
  });
  SkillPost.find = () => ({
    sort: () => ({
      limit: () => ({
        populate: () => ({
          lean: async () => [
            { _id: 's1', title: 'Learn React', type: 'teach', category: 'Frontend', tags: ['React'], status: 'open', authorId: sampleUsers[0] },
          ],
        }),
      }),
    }),
  });
  TeamPost.find = () => ({
    sort: () => ({
      limit: () => ({
        populate: () => ({
          lean: async () => [
            {
              _id: 't1',
              title: 'AI Hack Team',
              event_name: 'HackFest',
              category: 'hackathon',
              status: 'open',
              member_count: 2,
              team_size: 4,
              apply_by: '2099-12-31',
              host_id: sampleUsers[0],
            },
          ],
        }),
      }),
    }),
  });

  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();

  const res = await fetch(`http://127.0.0.1:${port}/api/search/suggestions`, {
    headers: { Authorization: `Bearer ${makeToken(uidUser)}` },
  });
  assert.equal(res.status, 200);
  const { people, skills, teams } = (await res.json()).data;
  assert.equal(people.length, 6);
  assert.ok(['Same department', 'Same year', 'Active on campus'].includes(people[0].reason));
  assert.equal(people[0].email, undefined);
  assert.equal(skills.length, 1);
  assert.equal(teams.length, 1);
});
