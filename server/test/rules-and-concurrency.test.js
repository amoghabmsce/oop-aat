import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, startTestServer, stopTestServer } from './testHelper.js';

describe('Triggers & Stored Procedure Concurrency', () => {
  let hostId;
  let s1;
  let s2;
  let postId;
  let teamId;
  const createdReqIds = [];

  before(async () => {
    await startTestServer();
    const studentsRes = await api('/api/students?limit=10');
    hostId = studentsRes.body.data[0].student_id;
    s1 = studentsRes.body.data[1].student_id;
    s2 = studentsRes.body.data[2].student_id;

    const pRes = await api('/api/skill-posts', {
      method: 'POST',
      body: {
        author_id: hostId,
        category_id: 1,
        post_type: 'teach',
        title: 'Trigger Test Skill Post',
        description: 'Testing MySQL triggers for self-requests and session confirmation.',
        skill_ids: [1],
      },
    });
    postId = pRes.body.data.post_id;

    const tRes = await api('/api/team-posts', {
      method: 'POST',
      body: {
        host_id: hostId,
        title: 'Concurrency Test Team (size 2)',
        event_name: 'Test Concurrency Event',
        event_date: '2027-04-01',
        apply_by: '2027-03-25',
        description: 'Team of size 2 (host + 1 open slot) to test parallel sp_admit_member.',
        team_size: 2,
        skill_ids: [1],
      },
    });
    teamId = tRes.body.data.team_post_id;
  });

  after(async () => {
    for (const rid of createdReqIds) {
      await api(`/api/skill-requests/${rid}`, { method: 'DELETE' });
    }
    if (teamId) await api(`/api/team-posts/${teamId}`, { method: 'DELETE' });
    if (postId) await api(`/api/skill-posts/${postId}`, { method: 'DELETE' });
    await stopTestServer();
  });

  it('Trigger blocks requesting own skill post and non-confirmed session scheduling', async () => {
    const ownReq = await api('/api/skill-requests', {
      method: 'POST',
      body: { post_id: postId, from_student_id: hostId, message: 'Self request' },
    });
    assert.equal(ownReq.status, 409);
    assert.match(ownReq.body.error.message, /own post/i);

    const validReq = await api('/api/skill-requests', {
      method: 'POST',
      body: { post_id: postId, from_student_id: s1, message: 'Valid request' },
    });
    assert.equal(validReq.status, 201);
    const reqId = validReq.body.data.request_id;
    createdReqIds.push(reqId);

    // Trigger blocks session before confirmation
    const badSess = await api('/api/skill-sessions', {
      method: 'POST',
      body: {
        request_id: reqId,
        start_at: '2027-04-02 10:00:00',
        end_at: '2027-04-02 11:00:00',
        place: 'Room 101',
      },
    });
    assert.equal(badSess.status, 409);
    assert.match(badSess.body.error.message, /confirmed/i);

    // Confirm then schedule succeeds
    const conf = await api(`/api/skill-requests/${reqId}/status`, {
      method: 'PATCH',
      body: { status: 'confirmed' },
    });
    assert.equal(conf.status, 200);

    const goodSess = await api('/api/skill-sessions', {
      method: 'POST',
      body: {
        request_id: reqId,
        start_at: '2027-04-02 10:00:00',
        end_at: '2027-04-02 11:00:00',
        place: 'Room 101',
      },
    });
    assert.equal(goodSess.status, 201);
  });

  it('sp_admit_member prevents overfill under parallel requests and rejects double admit', async () => {
    await api('/api/team-members', {
      method: 'POST',
      body: { team_post_id: teamId, student_id: s1 },
    });
    await api('/api/team-members', {
      method: 'POST',
      body: { team_post_id: teamId, student_id: s2 },
    });

    // Two parallel admits for the 1 remaining slot
    const [r1, r2] = await Promise.all([
      api('/api/team-members/status', {
        method: 'PATCH',
        body: { team_post_id: teamId, student_id: s1, action: 'admit' },
      }),
      api('/api/team-members/status', {
        method: 'PATCH',
        body: { team_post_id: teamId, student_id: s2, action: 'admit' },
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [200, 409]);

    const teamDetail = await api(`/api/team-posts/${teamId}`);
    assert.equal(teamDetail.body.data.spots_left, 0);
  });
});
