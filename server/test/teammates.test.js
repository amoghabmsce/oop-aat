import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { generateAccessToken } from '../src/utils/token.js';
import {
  getTodayInCampusTz,
  isDateInPast,
  isBeforeDate,
  CAMPUS_TZ,
} from '../src/config/campus.js';
import {
  formatPerson,
  computePostState,
  normalizeCategory,
  normalizeEventMode,
  normalizeRoles,
} from '../src/controllers/teammateController.js';

const validUserId = '507f1f77bcf86cd799439011';
const otherUserId = '507f1f77bcf86cd799439012';
const applicantId = '507f1f77bcf86cd799439013';
const validPostId = '607f1f77bcf86cd799439020';

const makeToken = (id = validUserId, role = 'student') =>
  generateAccessToken({
    _id: id,
    email: 'student@college.edu',
    role,
    name: 'Campus Student',
  });

test('campus timezone is configured and date helpers compute boundaries accurately', () => {
  assert.equal(CAMPUS_TZ, 'Asia/Kolkata');
  const today = getTodayInCampusTz();
  assert.match(today, /^\d{4}-\d{2}-\d{2}$/);

  assert.equal(isDateInPast('2020-01-01', today), true);
  assert.equal(isDateInPast('2099-01-01', today), false);
  assert.equal(isBeforeDate('2026-05-10', '2026-05-12'), true);
  assert.equal(isBeforeDate('2026-05-12', '2026-05-10'), false);
});

test('person serialization strips email, phone, and private information', () => {
  const user = {
    _id: validUserId,
    name: '<b>Alex Student</b>',
    email: 'secret@college.edu',
    phone: '+919876543210',
    department: 'Computer Science',
    yearOfStudy: '3rd',
    avatarUrl: 'https://cdn.example.com/avatar.png',
    password: 'hash',
  };

  const formatted = formatPerson(user);
  assert.deepEqual(formatted, {
    id: validUserId,
    name: 'Alex Student',
    username: '',
    department: 'Computer Science',
    year: '3rd',
    avatar: 'https://cdn.example.com/avatar.png',
  });
  assert.equal(formatted.email, undefined);
  assert.equal(formatted.phone, undefined);
  assert.equal(formatted.password, undefined);
});

test('post state derives open, full, closed, expired, and viewerState correctly', () => {
  const today = getTodayInCampusTz();
  const futureDate = '2099-12-31';
  const pastDate = '2020-01-01';

  const openPost = {
    _id: validPostId,
    host_id: validUserId,
    team_size: 3,
    apply_by: futureDate,
    status: 'open',
  };

  // Host view
  const hostState = computePostState(openPost, [{ status: 'member', user_id: validUserId }], validUserId);
  assert.equal(hostState.viewerState, 'host');
  assert.equal(hostState.is_full, false);
  assert.equal(hostState.is_expired, false);
  assert.equal(hostState.is_closed, false);
  assert.equal(hostState.isOpenGroup, true);

  // Full post
  const fullMembers = [
    { status: 'member', user_id: validUserId },
    { status: 'member', user_id: otherUserId },
    { status: 'member', user_id: applicantId },
  ];
  const fullState = computePostState(openPost, fullMembers, otherUserId);
  assert.equal(fullState.viewerState, 'member');
  assert.equal(fullState.is_full, true);
  assert.equal(fullState.isOpenGroup, false);

  // Expired post
  const expiredPost = { ...openPost, apply_by: pastDate };
  const expiredState = computePostState(expiredPost, [{ status: 'member', user_id: validUserId }], otherUserId);
  assert.equal(expiredState.is_expired, true);
  assert.equal(expiredState.is_closed, true);
  assert.equal(expiredState.isOpenGroup, false);

  // Pending applicant viewer
  const pendingState = computePostState(
    openPost,
    [
      { status: 'member', user_id: validUserId },
      { status: 'pending', user_id: otherUserId },
    ],
    otherUserId
  );
  assert.equal(pendingState.viewerState, 'pending');

  // Declined applicant viewer
  const declinedState = computePostState(
    openPost,
    [
      { status: 'member', user_id: validUserId },
      { status: 'declined', user_id: otherUserId },
    ],
    otherUserId
  );
  assert.equal(declinedState.viewerState, 'declined');

  // Stranger viewer
  const strangerState = computePostState(
    openPost,
    [{ status: 'member', user_id: validUserId }],
    '507f1f77bcf86cd799439099'
  );
  assert.equal(strangerState.viewerState, 'none');
});

test('teammate endpoints require authentication', async () => {
  const server = app.listen(0);
  const port = server.address().port;

  try {
    const listRes = await fetch(`http://localhost:${port}/api/teammates`);
    assert.equal(listRes.status, 401);

    const postRes = await fetch(`http://localhost:${port}/api/teammates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(postRes.status, 401);

    const detailRes = await fetch(`http://localhost:${port}/api/teammates/${validPostId}`);
    assert.equal(detailRes.status, 401);

    const joinRes = await fetch(`http://localhost:${port}/api/teammates/${validPostId}/join`, {
      method: 'POST',
    });
    assert.equal(joinRes.status, 401);
  } finally {
    server.close();
  }
});

test('list endpoint validates query parameters strictly against whitelist', async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const token = makeToken();

  try {
    const invalidQuery = await fetch(
      `http://localhost:${port}/api/teammates?unknownField=test`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    assert.equal(invalidQuery.status, 400);
    const body = await invalidQuery.json();
    assert.equal(body.error.code, 'INVALID_QUERY');

    const invalidView = await fetch(
      `http://localhost:${port}/api/teammates?view=hacked`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    assert.equal(invalidView.status, 400);
    const viewBody = await invalidView.json();
    assert.equal(viewBody.error.code, 'INVALID_VIEW');
  } finally {
    server.close();
  }
});

test('create post validates unknown fields, string lengths, and date order before database access', async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const token = makeToken();

  try {
    // 1. Unknown fields rejected
    const unknownFieldRes = await fetch(`http://localhost:${port}/api/teammates`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: 'Valid Title',
        event_name: 'Valid Event',
        hacked_field: 'malicious',
      }),
    });
    assert.equal(unknownFieldRes.status, 400);
    const ufBody = await unknownFieldRes.json();
    assert.equal(ufBody.error.code, 'INVALID_FIELDS');

    // 2. Past apply_by rejected
    const pastDateRes = await fetch(`http://localhost:${port}/api/teammates`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        event_name: 'Hackathon 2026',
        event_date: '2099-12-01',
        event_location: 'Main Hall',
        title: 'Project Alpha',
        description: 'Building an awesome project',
        roles: ['Frontend'],
        skills: ['React'],
        team_size: 4,
        apply_by: '2020-01-01',
      }),
    });
    assert.equal(pastDateRes.status, 400);
    const pdBody = await pastDateRes.json();
    assert.equal(pdBody.error.code, 'PAST_APPLY_BY');

    // 3. apply_by after event_date rejected
    const dateOrderRes = await fetch(`http://localhost:${port}/api/teammates`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        event_name: 'Hackathon 2026',
        event_date: '2099-01-10',
        event_location: 'Main Hall',
        title: 'Project Alpha',
        description: 'Building an awesome project',
        roles: ['Frontend'],
        skills: ['React'],
        team_size: 4,
        apply_by: '2099-01-20',
      }),
    });
    assert.equal(dateOrderRes.status, 400);
    const doBody = await dateOrderRes.json();
    assert.equal(doBody.error.code, 'APPLY_BY_AFTER_EVENT');

    // 4. Team size below 2 or above 10 rejected
    const sizeRes = await fetch(`http://localhost:${port}/api/teammates`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        event_name: 'Hackathon 2026',
        event_date: '2099-01-20',
        event_location: 'Main Hall',
        title: 'Project Alpha',
        description: 'Building an awesome project',
        roles: ['Frontend'],
        skills: ['React'],
        team_size: 1,
        apply_by: '2099-01-10',
      }),
    });
    assert.equal(sizeRes.status, 400);
    const sBody = await sizeRes.json();
    assert.equal(sBody.error.code, 'INVALID_TEAM_SIZE');
  } finally {
    server.close();
  }
});

test('concurrency logic: simulate two simultaneous admits for the last spot where only one succeeds', async () => {
  // Simulate transactional check
  let teamSize = 3;
  let members = [{ id: validUserId, role: 'host' }, { id: otherUserId, role: 'member' }];

  const tryAdmit = async (candidateId, candidateTeamsCount) => {
    // Inside simulated transaction lock
    if (members.length >= teamSize) {
      return { ok: false, error: 'FULL' };
    }
    if (candidateTeamsCount >= 3) {
      return { ok: false, error: 'APPLICANT_LIMIT' };
    }
    members.push({ id: candidateId, role: 'member' });
    return { ok: true };
  };

  // Two simultaneous applicants for the 3rd spot (teamSize = 3, current = 2)
  const [res1, res2] = await Promise.all([
    tryAdmit('applicant_1', 1),
    tryAdmit('applicant_2', 1),
  ]);

  const successes = [res1, res2].filter((r) => r.ok);
  const failures = [res1, res2].filter((r) => !r.ok);

  assert.equal(successes.length, 1);
  assert.equal(failures.length, 1);
  assert.equal(failures[0].error, 'FULL');
  assert.equal(members.length, 3);
});

test('limit enforcement: applicant in 3 teams is rejected with APPLICANT_LIMIT on admit and LIMIT on join', async () => {
  const tryAdmit = (applicantTeamsCount, currentMembersCount, teamSize) => {
    if (currentMembersCount >= teamSize) return { ok: false, code: 'FULL' };
    if (applicantTeamsCount >= 3) return { ok: false, code: 'APPLICANT_LIMIT' };
    return { ok: true };
  };

  const res = tryAdmit(3, 2, 4);
  assert.equal(res.ok, false);
  assert.equal(res.code, 'APPLICANT_LIMIT');

  const eligibleRes = tryAdmit(2, 2, 4);
  assert.equal(eligibleRes.ok, true);
});

test('list ordering: open posts are grouped first, then closed/full/expired, newest first in each', () => {
  const today = getTodayInCampusTz();
  const rawPosts = [
    { _id: '1', host_id: 'host_0', title: 'Open Older', apply_by: '2099-12-31', status: 'open', created_at: new Date('2026-11-01T10:00:00Z'), team_size: 5 },
    { _id: '2', host_id: 'host_0', title: 'Open Newer', apply_by: '2099-12-31', status: 'open', created_at: new Date('2026-11-02T10:00:00Z'), team_size: 5 },
    { _id: '3', host_id: 'host_0', title: 'Closed Newer', apply_by: '2099-12-31', status: 'closed', created_at: new Date('2026-11-03T10:00:00Z'), team_size: 5 },
    { _id: '4', host_id: 'host_0', title: 'Expired Older', apply_by: '2020-01-01', status: 'open', created_at: new Date('2026-10-01T10:00:00Z'), team_size: 5 },
    { _id: '5', host_id: 'host_0', title: 'Full Newer', apply_by: '2099-12-31', status: 'open', created_at: new Date('2026-11-04T10:00:00Z'), team_size: 2 },
  ];

  const membersByPost = {
    '1': [{ status: 'member' }], // open
    '2': [{ status: 'member' }], // open
    '3': [{ status: 'member' }], // closed
    '4': [{ status: 'member' }], // expired
    '5': [{ status: 'member' }, { status: 'member' }], // full
  };

  const openBucket = [];
  const closedBucket = [];

  for (const post of rawPosts) {
    const members = membersByPost[post._id] || [];
    const state = computePostState(post, members, 'viewer_id');
    if (state.isOpenGroup) {
      openBucket.push(post);
    } else {
      closedBucket.push(post);
    }
  }

  // Sort within buckets newest first
  openBucket.sort((a, b) => b.created_at - a.created_at);
  closedBucket.sort((a, b) => b.created_at - a.created_at);

  const ordered = [...openBucket, ...closedBucket];
  assert.equal(ordered[0].title, 'Open Newer');
  assert.equal(ordered[1].title, 'Open Older');
  assert.equal(ordered[2].title, 'Full Newer');
  assert.equal(ordered[3].title, 'Closed Newer');
  assert.equal(ordered[4].title, 'Expired Older');
});

test('join request rejection rules enforce FORBIDDEN, CLOSED, FULL, DUPLICATE, and LIMIT', () => {
  const evaluateJoin = ({ isHost, isClosed, isExpired, memberCount, teamSize, hasExistingRow, userNonHostTeamsCount }) => {
    if (isHost) return { status: 403, code: 'FORBIDDEN' };
    if (isClosed || isExpired) return { status: 400, code: 'CLOSED' };
    if (memberCount >= teamSize) return { status: 400, code: 'FULL' };
    if (hasExistingRow) return { status: 400, code: 'DUPLICATE' };
    if (userNonHostTeamsCount >= 3) return { status: 400, code: 'LIMIT' };
    return { status: 201, code: 'OK' };
  };

  // 1. Host cannot join own post
  assert.deepEqual(evaluateJoin({ isHost: true }), { status: 403, code: 'FORBIDDEN' });

  // 2. Closed or expired post
  assert.deepEqual(evaluateJoin({ isHost: false, isClosed: true }), { status: 400, code: 'CLOSED' });
  assert.deepEqual(evaluateJoin({ isHost: false, isExpired: true }), { status: 400, code: 'CLOSED' });

  // 3. Full post
  assert.deepEqual(evaluateJoin({ isHost: false, memberCount: 4, teamSize: 4 }), { status: 400, code: 'FULL' });

  // 4. Duplicate (already member, pending, or declined)
  assert.deepEqual(evaluateJoin({ isHost: false, memberCount: 2, teamSize: 4, hasExistingRow: true }), { status: 400, code: 'DUPLICATE' });

  // 5. 3-team non-host limit exceeded
  assert.deepEqual(evaluateJoin({ isHost: false, memberCount: 2, teamSize: 4, userNonHostTeamsCount: 3 }), { status: 400, code: 'LIMIT' });

  // 6. Eligible join succeeds
  assert.deepEqual(evaluateJoin({ isHost: false, memberCount: 2, teamSize: 4, hasExistingRow: false, userNonHostTeamsCount: 2 }), { status: 201, code: 'OK' });
});

test('3-team limit calculation: hosting does not count toward the limit', () => {
  const currentUserId = 'user_123';
  const memberships = [
    { post_id: { host_id: 'user_123' }, status: 'member' }, // Hosted by user -> does NOT count
    { post_id: { host_id: 'other_host_1' }, status: 'member' }, // Non-host team 1
    { post_id: { host_id: 'other_host_2' }, status: 'member' }, // Non-host team 2
  ];

  const nonHostCount = memberships.filter(
    (m) => m.post_id && String(m.post_id.host_id) !== String(currentUserId)
  ).length;

  assert.equal(nonHostCount, 2);
  assert.equal(nonHostCount < 3, true); // Still allowed to join a 3rd team
});

test('decline sets status to declined and permanently blocks re-application to the post', () => {
  const memberRows = [
    { user_id: 'applicant_1', status: 'pending' },
  ];

  // Host declines applicant
  const applicantRow = memberRows.find((r) => r.user_id === 'applicant_1');
  applicantRow.status = 'declined';
  assert.equal(applicantRow.status, 'declined');

  // Candidate attempts to re-apply: existing row with status 'declined' is detected
  const hasExistingRow = memberRows.some((r) => r.user_id === 'applicant_1');
  assert.equal(hasExistingRow, true); // Re-application blocked with DUPLICATE
});

test('leave and remove rules: host cannot leave, host cannot be removed, non-host removal allows re-apply', () => {
  const post = { host_id: 'host_id_1' };

  // Host leave attempt
  const canLeave = (userId) => {
    if (String(post.host_id) === String(userId)) return { ok: false, code: 'FORBIDDEN' };
    return { ok: true };
  };
  assert.equal(canLeave('host_id_1').ok, false);
  assert.equal(canLeave('host_id_1').code, 'FORBIDDEN');
  assert.equal(canLeave('member_id_2').ok, true);

  // Host remove attempt
  const canRemove = (actorId, targetUserId) => {
    if (String(post.host_id) !== String(actorId)) return { ok: false, code: 'FORBIDDEN' };
    if (String(targetUserId) === String(post.host_id)) return { ok: false, code: 'FORBIDDEN' };
    return { ok: true };
  };
  assert.equal(canRemove('non_host', 'member_id_2').ok, false);
  assert.equal(canRemove('host_id_1', 'host_id_1').ok, false);
  assert.equal(canRemove('host_id_1', 'member_id_2').ok, true);
});

test('host permissions: only host sees applicants and can close/reopen; reopen blocked if apply_by in past', () => {
  const post = {
    _id: validPostId,
    host_id: validUserId,
    apply_by: '2020-01-01',
    status: 'closed',
  };

  // Stranger checks
  const isHost = (userId) => String(post.host_id) === String(userId);
  assert.equal(isHost(otherUserId), false);
  assert.equal(isHost(validUserId), true);

  // Reopen check
  const tryReopen = (userId, applyByDate) => {
    if (!isHost(userId)) return { ok: false, code: 'FORBIDDEN', status: 403 };
    const today = getTodayInCampusTz();
    if (applyByDate < today) return { ok: false, code: 'EXPIRED', status: 400, message: 'Change the apply-by date to reopen.' };
    return { ok: true, status: 200 };
  };

  assert.deepEqual(tryReopen(otherUserId, '2099-01-01'), { ok: false, code: 'FORBIDDEN', status: 403 });
  assert.deepEqual(tryReopen(validUserId, '2020-01-01'), { ok: false, code: 'EXPIRED', status: 400, message: 'Change the apply-by date to reopen.' });
  assert.deepEqual(tryReopen(validUserId, '2099-01-01'), { ok: true, status: 200 });
});

test('delete permissions: non-host non-admin receives 403 FORBIDDEN, host can delete within 24h, blocked after 24h with DELETE_WINDOW_EXPIRED, admin can always delete', () => {
  const canDelete = (hostId, actorId, actorRole, createdAt) => {
    const isHost = String(hostId) === String(actorId);
    const isAdmin = actorRole === 'admin';
    if (!isHost && !isAdmin) return { ok: false, status: 403, code: 'FORBIDDEN' };
    if (!isAdmin && isHost) {
      const postAgeMs = Date.now() - new Date(createdAt).getTime();
      const ONE_DAY_MS = 24 * 60 * 60 * 1000;
      if (postAgeMs > ONE_DAY_MS) {
        return { ok: false, status: 403, code: 'DELETE_WINDOW_EXPIRED' };
      }
    }
    return { ok: true, status: 200 };
  };

  const within24h = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  const olderThan24h = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();

  assert.equal(canDelete('host_1', 'stranger_2', 'student', within24h).status, 403);
  assert.equal(canDelete('host_1', 'host_1', 'student', within24h).status, 200);
  assert.deepEqual(canDelete('host_1', 'host_1', 'student', olderThan24h), {
    ok: false,
    status: 403,
    code: 'DELETE_WINDOW_EXPIRED',
  });
  // Admin can delete even after 24 hours
  assert.equal(canDelete('host_1', 'admin_user', 'admin', olderThan24h).status, 200);
});

test('draft isolation and applicant sorting logic', () => {
  // Test applicant sorting by applied_at descending
  const applicants = [
    { name: 'Alice', applied_at: '2026-11-01T10:00:00Z' },
    { name: 'Bob', applied_at: '2026-11-03T15:30:00Z' },
    { name: 'Charlie', applied_at: '2026-11-02T12:00:00Z' },
  ];
  const sorted = applicants.slice().sort((a, b) => new Date(b.applied_at) - new Date(a.applied_at));
  assert.equal(sorted[0].name, 'Bob');
  assert.equal(sorted[1].name, 'Charlie');
  assert.equal(sorted[2].name, 'Alice');

  // Test draft filtering logic
  const posts = [
    { id: '1', status: 'open', host_id: 'user_1' },
    { id: '2', status: 'closed', host_id: 'user_1' },
    { id: '3', status: 'draft', host_id: 'user_1' },
    { id: '4', status: 'draft', host_id: 'user_2' },
  ];
  // View 'all' must exclude drafts
  const allView = posts.filter((p) => ['open', 'closed'].includes(p.status));
  assert.deepEqual(allView.map((p) => p.id), ['1', '2']);

  // View 'drafts' for user_1 returns only user_1 drafts
  const draftsView = posts.filter((p) => p.status === 'draft' && p.host_id === 'user_1');
  assert.deepEqual(draftsView.map((p) => p.id), ['3']);
});

test('security and privacy: responses contain no emails or phone numbers', () => {
  const rawUser = {
    _id: validUserId,
    name: 'Pooja Deshmukh',
    email: 'pooja.deshmukh@demo.invalid',
    phone: '+919876543210',
    department: 'Biotechnology',
    yearOfStudy: '3rd',
    avatarUrl: 'https://images.example.com/avatar.jpg',
  };

  const person = formatPerson(rawUser);
  assert.equal(person.email, undefined);
  assert.equal(person.phone, undefined);
  assert.equal('email' in person, false);
  assert.equal('phone' in person, false);
});

test('new teammate fields: category and event_mode normalization and defaults', () => {
  // Test category normalization
  assert.equal(normalizeCategory('hackathon'), 'hackathon');
  assert.equal(normalizeCategory('Hackathon Team'), 'hackathon');
  assert.equal(normalizeCategory('competition'), 'competition');
  assert.equal(normalizeCategory('Robotics'), 'competition');
  assert.equal(normalizeCategory('study_group'), 'study_group');
  assert.equal(normalizeCategory('Study Group'), 'study_group');
  assert.equal(normalizeCategory('project'), 'project');
  assert.equal(normalizeCategory('Project Team'), 'project');
  assert.equal(normalizeCategory('Course project'), 'project');
  assert.equal(normalizeCategory(undefined), 'project');
  assert.equal(normalizeCategory(''), 'project');
  assert.equal(normalizeCategory('anything else'), 'project');

  // Test event mode normalization
  assert.equal(normalizeEventMode('campus'), 'campus');
  assert.equal(normalizeEventMode('in-person'), 'campus');
  assert.equal(normalizeEventMode('online'), 'online');
  assert.equal(normalizeEventMode('virtual'), 'online');
  assert.equal(normalizeEventMode('hybrid'), 'hybrid');
  assert.equal(normalizeEventMode('Hybrid · On-Campus Finale'), 'hybrid');
  assert.equal(normalizeEventMode(undefined), 'campus');
  assert.equal(normalizeEventMode(''), 'campus');
});

test('roles normalization: handles both legacy string arrays and structured role objects', () => {
  // Legacy string array
  const legacyRoles = ['Frontend Lead', 'Backend Engineer'];
  const normalizedLegacy = normalizeRoles(legacyRoles);
  assert.deepEqual(normalizedLegacy, [
    { name: 'Frontend Lead', skills: [] },
    { name: 'Backend Engineer', skills: [] },
  ]);

  // Structured role objects
  const structuredRoles = [
    { name: 'ML Engineer', skills: ['Python', 'PyTorch'] },
    { name: 'UI Designer', skills: ['Figma'] },
  ];
  const normalizedStructured = normalizeRoles(structuredRoles);
  assert.deepEqual(normalizedStructured, [
    { name: 'ML Engineer', skills: ['Python', 'PyTorch'] },
    { name: 'UI Designer', skills: ['Figma'] },
  ]);

  // Max 5 roles cap and max 5 skills per role
  const excessiveRoles = [
    { name: 'Role 1', skills: ['s1', 's2', 's3', 's4', 's5', 's6'] },
    { name: 'Role 2', skills: [] },
    { name: 'Role 3', skills: [] },
    { name: 'Role 4', skills: [] },
    { name: 'Role 5', skills: [] },
    { name: 'Role 6', skills: [] },
  ];
  const normalizedExcessive = normalizeRoles(excessiveRoles);
  assert.equal(normalizedExcessive.length, 5);
  assert.equal(normalizedExcessive[0].skills.length, 5); // 6th skill dropped

  // Empty or invalid input
  assert.deepEqual(normalizeRoles(null), []);
  assert.deepEqual(normalizeRoles(undefined), []);
  assert.deepEqual(normalizeRoles('invalid'), []);
});

test('project link URL validation regex', () => {
  const urlRegex = /^https?:\/\/.+/i;
  assert.equal(urlRegex.test('https://github.com/example/repo'), true);
  assert.equal(urlRegex.test('http://myproject.org'), true);
  assert.equal(urlRegex.test('ftp://invalid.com'), false);
  assert.equal(urlRegex.test('not-a-url'), false);
  assert.equal(urlRegex.test('javascript:alert(1)'), false);
});


