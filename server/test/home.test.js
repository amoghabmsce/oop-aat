import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { generateAccessToken } from '../src/utils/token.js';
import { DEPARTMENTS } from '../../shared/constants/departments.js';
import { HOME_RANKING } from '../src/config/homeRanking.js';
import { REASON_TEMPLATES } from '../src/constants/homeTemplates.js';
import { toISOUTC, getTodayCampusTZ, getDaysDifference } from '../src/controllers/homeController.js';

const validUserId = '507f1f77bcf86cd799439011';
const validToken = generateAccessToken({
  _id: validUserId,
  id: validUserId,
  email: 'presenter@college.edu',
  role: 'student',
  name: 'Presenter User',
});

test('Feed API Parameter Validation & Security Guardrails', async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api/feed`;

  try {
    // 1. Rejects unauthenticated request with 401
    const resUnauth = await fetch(baseUrl);
    assert.equal(resUnauth.status, 401);
    const jsonUnauth = await resUnauth.json();
    assert.equal(jsonUnauth.success, false);
    assert.equal(jsonUnauth.error.code, 'AUTH_TOKEN_MISSING');

    const authHeaders = { Authorization: `Bearer ${validToken}` };

    // 2. Rejects unknown parameter with 400
    const resUnknownParam = await fetch(`${baseUrl}?unexpected=true`, { headers: authHeaders });
    assert.equal(resUnknownParam.status, 400);
    const jsonUnknownParam = await resUnknownParam.json();
    assert.equal(jsonUnknownParam.error.code, 'INVALID_QUERY');

    // 3. Rejects invalid type with 400
    const resInvalidType = await fetch(`${baseUrl}?type=hackathons`, { headers: authHeaders });
    assert.equal(resInvalidType.status, 400);
    assert.equal((await resInvalidType.json()).error.code, 'INVALID_TYPE');

    // 4. Rejects invalid department with 400
    const resInvalidDept = await fetch(`${baseUrl}?department=QuantumPhysics`, { headers: authHeaders });
    assert.equal(resInvalidDept.status, 400);
    assert.equal((await resInvalidDept.json()).error.code, 'INVALID_DEPARTMENT');

    // 5. Accepts valid department from DEPARTMENTS list
    const validDept = DEPARTMENTS[0];
    const resValidDept = await fetch(`${baseUrl}?department=${encodeURIComponent(validDept)}`, { headers: authHeaders });
    assert.notEqual(resValidDept.status, 400);

    // 6. Rejects invalid openOnly boolean
    const resInvalidOpen = await fetch(`${baseUrl}?openOnly=yes`, { headers: authHeaders });
    assert.equal(resInvalidOpen.status, 400);
    assert.equal((await resInvalidOpen.json()).error.code, 'INVALID_OPEN_ONLY');

    // 7. Rejects invalid endingSoon boolean
    const resInvalidEnding = await fetch(`${baseUrl}?endingSoon=soon`, { headers: authHeaders });
    assert.equal(resInvalidEnding.status, 400);
    assert.equal((await resInvalidEnding.json()).error.code, 'INVALID_ENDING_SOON');

    // 8. Rejects invalid sort
    const resInvalidSort = await fetch(`${baseUrl}?sort=popular`, { headers: authHeaders });
    assert.equal(resInvalidSort.status, 400);
    assert.equal((await resInvalidSort.json()).error.code, 'INVALID_SORT');

    // 9. Rejects invalid limit (< 1 or > 20 or non-int)
    const resNegativeLimit = await fetch(`${baseUrl}?limit=0`, { headers: authHeaders });
    assert.equal(resNegativeLimit.status, 400);
    const resHugeLimit = await fetch(`${baseUrl}?limit=25`, { headers: authHeaders });
    assert.equal(resHugeLimit.status, 400);
    const resFloatLimit = await fetch(`${baseUrl}?limit=5.5`, { headers: authHeaders });
    assert.equal(resFloatLimit.status, 400);

    // 10. Rejects malformed cursor
    const resInvalidCursor = await fetch(`${baseUrl}?cursor=not_a_valid_cursor`, { headers: authHeaders });
    assert.equal(resInvalidCursor.status, 400);
    assert.equal((await resInvalidCursor.json()).error.code, 'INVALID_CURSOR');
  } finally {
    server.close();
  }
});

test('Home Ranking Scoring & Recommendation Weights Unit Tests', () => {
  const { WEIGHTS } = HOME_RANKING;

  // Freshness weights
  assert.equal(WEIGHTS.FRESHNESS_24H, 3);
  assert.equal(WEIGHTS.FRESHNESS_72H, 2);
  assert.equal(WEIGHTS.FRESHNESS_7D, 1);

  // Skill matches
  assert.equal(WEIGHTS.TEAM_SKILL_MATCH_PER_SKILL, 3);
  assert.equal(WEIGHTS.MAX_TEAM_SKILL_MATCHES, 4); // Max 12
  assert.equal(WEIGHTS.SKILL_SHARE_MATCH_PER_TAG, 4);
  assert.equal(WEIGHTS.MAX_SKILL_TAG_MATCHES, 3); // Max 12

  // Other bonuses
  assert.equal(WEIGHTS.SAME_DEPARTMENT, 1);
  assert.equal(WEIGHTS.ENDING_SOON, 2);
  assert.equal(WEIGHTS.SPOTS_LEFT, 1);
  assert.equal(WEIGHTS.CLOSED_PENALTY, -100);

  // Simulation: Team request needing React outranks non-matching one for React viewer
  const viewerSkills = ['react', 'git'];
  const post1Skills = ['react', 'python']; // matches 1 -> +3
  const post2Skills = ['rust', 'c++']; // matches 0 -> 0

  const matchScore1 = post1Skills.filter((s) => viewerSkills.includes(s)).length * WEIGHTS.TEAM_SKILL_MATCH_PER_SKILL;
  const matchScore2 = post2Skills.filter((s) => viewerSkills.includes(s)).length * WEIGHTS.TEAM_SKILL_MATCH_PER_SKILL;
  assert.equal(matchScore1, 3);
  assert.equal(matchScore2, 0);
  assert.ok(matchScore1 > matchScore2);

  // Simulation: Teach post matching skillsIWantToLearn outranks non-matching
  const viewerLearn = ['figma', 'python'];
  const teachPost1Tags = ['figma', 'ui/ux']; // matches 1 -> +4
  const teachPost2Tags = ['guitar', 'music']; // matches 0 -> 0
  const teachScore1 = teachPost1Tags.filter((t) => viewerLearn.includes(t)).length * WEIGHTS.SKILL_SHARE_MATCH_PER_TAG;
  const teachScore2 = teachPost2Tags.filter((t) => viewerLearn.includes(t)).length * WEIGHTS.SKILL_SHARE_MATCH_PER_TAG;
  assert.equal(teachScore1, 4);
  assert.equal(teachScore2, 0);
  assert.ok(teachScore1 > teachScore2);

  // Simulation: Closed posts sink
  const openScore = 10;
  const closedScore = openScore + WEIGHTS.CLOSED_PENALTY;
  assert.ok(closedScore < 0);
});

test('Reason Templates conform to 60-character plain text constraint', () => {
  const reasonSkill = REASON_TEMPLATES.SKILL_MATCH(['React', 'TypeScript', 'Node.js']);
  assert.ok(reasonSkill.length <= 60, `Reason '${reasonSkill}' exceeds 60 chars`);
  assert.ok(reasonSkill.startsWith('Matches React'));

  const reasonTeach = REASON_TEMPLATES.TEACH_MATCH('Machine Learning');
  assert.ok(reasonTeach.length <= 60, `Reason '${reasonTeach}' exceeds 60 chars`);

  const reasonEnding = REASON_TEMPLATES.ENDING_SOON(3);
  assert.equal(reasonEnding, 'Applications close in 3 days');
  assert.ok(reasonEnding.length <= 60);

  const reasonDept = REASON_TEMPLATES.SAME_DEPARTMENT;
  assert.equal(reasonDept, 'From your department');
  assert.ok(reasonDept.length <= 60);
});

test('Timestamps are valid ISO 8601 UTC with Z', () => {
  const now = new Date();
  const iso = toISOUTC(now);
  assert.ok(iso.endsWith('Z'), `Expected '${iso}' to end with 'Z'`);
  assert.ok(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(iso));

  // Fallback for null/undefined
  const fallback = toISOUTC(null);
  assert.ok(fallback.endsWith('Z'));
});

test('CAMPUS_TZ date helpers return valid YYYY-MM-DD', () => {
  const today = getTodayCampusTZ();
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(today));

  const diff = getDaysDifference('2026-11-20', '2026-11-14');
  assert.equal(diff, 6);
});

test('Sessions & Suggestions API Endpoints Guardrails', async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const authHeaders = { Authorization: `Bearer ${validToken}` };

  try {
    // 1. Sessions requires authentication
    const unauthSessions = await fetch(`http://localhost:${port}/api/home/sessions`);
    assert.equal(unauthSessions.status, 401);

    const unauthUpcoming = await fetch(`http://localhost:${port}/api/sessions/upcoming`);
    assert.equal(unauthUpcoming.status, 401);

    // 2. Suggestions requires authentication
    const unauthSuggestions = await fetch(`http://localhost:${port}/api/home/suggestions`);
    assert.equal(unauthSuggestions.status, 401);

    // 3. Authenticated sessions returns valid shape
    const authSessions = await fetch(`http://localhost:${port}/api/home/sessions`, { headers: authHeaders });
    assert.equal(authSessions.status, 200);
    const sessionsJson = await authSessions.json();
    assert.equal(sessionsJson.success, true);
    assert.ok(Array.isArray(sessionsJson.data.sessions));

    // 4. Authenticated upcoming sessions returns valid shape
    const authUpcoming = await fetch(`http://localhost:${port}/api/sessions/upcoming`, { headers: authHeaders });
    assert.equal(authUpcoming.status, 200);
    const upcomingJson = await authUpcoming.json();
    assert.equal(upcomingJson.success, true);
    assert.ok(Array.isArray(upcomingJson.data.sessions));

    // 5. Dismissal endpoint guards
    // Cannot dismiss self -> 400
    const dismissSelf = await fetch(`http://localhost:${port}/api/home/suggestions/${validUserId}/dismiss`, {
      method: 'POST',
      headers: authHeaders,
    });
    assert.equal(dismissSelf.status, 400);
    assert.equal((await dismissSelf.json()).error.code, 'DISMISS_SELF_FORBIDDEN');

    // Invalid id format -> 404
    const dismissInvalid = await fetch(`http://localhost:${port}/api/home/suggestions/invalid-id/dismiss`, {
      method: 'POST',
      headers: authHeaders,
    });
    assert.equal(dismissInvalid.status, 404);
  } finally {
    server.close();
  }
});

test('User Profile Endpoint /api/users/:id Security & Privacy Guardrails', async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const authHeaders = { Authorization: `Bearer ${validToken}` };

  try {
    // 1. Unauthenticated request returns 401
    const unauthProfile = await fetch(`http://localhost:${port}/api/users/${validUserId}`);
    assert.equal(unauthProfile.status, 401);

    // 2. Unknown ID returns 404
    const unknownProfile = await fetch(`http://localhost:${port}/api/users/507f1f77bcf86cd799439099`, {
      headers: authHeaders,
    });
    assert.equal(unknownProfile.status, 404);
    const unknownJson = await unknownProfile.json();
    assert.equal(unknownJson.success, false);
    assert.equal(unknownJson.error.code, 'USER_NOT_FOUND');

    // 3. Invalid ObjectId format returns 404
    const invalidIdProfile = await fetch(`http://localhost:${port}/api/users/not-valid-id`, {
      headers: authHeaders,
    });
    assert.equal(invalidIdProfile.status, 404);
  } finally {
    server.close();
  }
});

test('Home Status & Notifications Endpoints Security Guardrails', async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const authHeaders = {
    Authorization: `Bearer ${validToken}`,
    'Content-Type': 'application/json',
  };

  try {
    // 1. GET /api/home/status
    const unauthStatus = await fetch(`http://localhost:${port}/api/home/status`);
    assert.equal(unauthStatus.status, 401);

    const authStatus = await fetch(`http://localhost:${port}/api/home/status`, { headers: authHeaders });
    assert.equal(authStatus.status, 200);
    const statusJson = await authStatus.json();
    assert.equal(statusJson.success, true);
    assert.ok(statusJson.data);
    assert.equal(typeof statusJson.data.unreadCount, 'number');
    assert.equal(typeof statusJson.data.newPostsCount, 'number');

    // 2. GET /api/notifications
    const unauthNotifs = await fetch(`http://localhost:${port}/api/notifications`);
    assert.equal(unauthNotifs.status, 401);

    const invalidLimit = await fetch(`http://localhost:${port}/api/notifications?limit=99`, { headers: authHeaders });
    assert.equal(invalidLimit.status, 400);
    assert.equal((await invalidLimit.json()).error.code, 'INVALID_LIMIT');

    const invalidCursor = await fetch(`http://localhost:${port}/api/notifications?cursor=not-base64`, { headers: authHeaders });
    assert.equal(invalidCursor.status, 400);
    assert.equal((await invalidCursor.json()).error.code, 'INVALID_CURSOR');

    const validNotifs = await fetch(`http://localhost:${port}/api/notifications`, { headers: authHeaders });
    assert.equal(validNotifs.status, 200);
    const notifsJson = await validNotifs.json();
    assert.equal(notifsJson.success, true);
    assert.ok(Array.isArray(notifsJson.data.items));

    // 3. POST /api/notifications/read
    const unauthRead = await fetch(`http://localhost:${port}/api/notifications/read`, { method: 'POST' });
    assert.equal(unauthRead.status, 401);

    const invalidReadPayload = await fetch(`http://localhost:${port}/api/notifications/read`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({}),
    });
    assert.equal(invalidReadPayload.status, 400);
    assert.equal((await invalidReadPayload.json()).error.code, 'INVALID_PAYLOAD');

    const validReadPayload = await fetch(`http://localhost:${port}/api/notifications/read`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ all: true }),
    });
    assert.equal(validReadPayload.status, 200);
    const readJson = await validReadPayload.json();
    assert.equal(readJson.success, true);
    assert.equal(typeof readJson.data.unreadCount, 'number');
  } finally {
    server.close();
  }
});

test('Search API /api/search Security & Parameter Validation Guardrails', async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const authHeaders = { Authorization: `Bearer ${validToken}` };

  try {
    // 1. Unauthenticated request returns 401
    const unauthSearch = await fetch(`http://localhost:${port}/api/search?q=test`);
    assert.equal(unauthSearch.status, 401);

    // 2. Unknown query parameters return 400
    const unknownParam = await fetch(`http://localhost:${port}/api/search?q=react&filter=true`, {
      headers: authHeaders,
    });
    assert.equal(unknownParam.status, 400);
    assert.equal((await unknownParam.json()).error.code, 'INVALID_QUERY');

    // 3. Missing query parameter returns 400
    const missingQ = await fetch(`http://localhost:${port}/api/search`, {
      headers: authHeaders,
    });
    assert.equal(missingQ.status, 400);
    assert.equal((await missingQ.json()).error.code, 'INVALID_QUERY');

    // 4. Query length < 2 returns 400
    const tooShort = await fetch(`http://localhost:${port}/api/search?q=a`, {
      headers: authHeaders,
    });
    assert.equal(tooShort.status, 400);
    assert.equal((await tooShort.json()).error.code, 'INVALID_QUERY');

    // 5. Query length > 50 returns 400
    const tooLong = await fetch(`http://localhost:${port}/api/search?q=${'a'.repeat(51)}`, {
      headers: authHeaders,
    });
    assert.equal(tooLong.status, 400);
    assert.equal((await tooLong.json()).error.code, 'INVALID_QUERY');

    // 6. Valid query returns 200 with sanitized people, teams, skills
    const validSearch = await fetch(`http://localhost:${port}/api/search?q=design`, {
      headers: authHeaders,
    });
    assert.equal(validSearch.status, 200);
    const searchJson = await validSearch.json();
    assert.equal(searchJson.success, true);
    assert.ok(Array.isArray(searchJson.data.people));
    assert.ok(Array.isArray(searchJson.data.teams));
    assert.ok(Array.isArray(searchJson.data.skills));
  } finally {
    server.close();
  }
});




