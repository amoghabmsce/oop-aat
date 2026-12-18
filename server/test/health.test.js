import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, startTestServer, stopTestServer } from './testHelper.js';

describe('Health & Dashboard API', () => {
  before(async () => {
    await startTestServer();
  });

  after(async () => {
    await stopTestServer();
  });

  it('GET /api/health returns SELECT 1 ok', async () => {
    const res = await api('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('GET /api/dashboard returns counts for all 11 tables and 5 newest posts/teams', async () => {
    const res = await api('/api/dashboard');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.counts.departments >= 6);
    assert.ok(res.body.data.counts.students >= 60);
    assert.equal(res.body.data.newestSkillPosts.length, 5);
    assert.equal(res.body.data.newestTeamPosts.length, 5);
  });
});
