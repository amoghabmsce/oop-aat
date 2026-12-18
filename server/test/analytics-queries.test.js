import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { api, startTestServer, stopTestServer } from './testHelper.js';

describe('Analytics & Example Queries API', () => {
  before(async () => {
    await startTestServer();
  });

  after(async () => {
    await stopTestServer();
  });

  it('GET /api/analytics returns all 10 insights with non-empty rows', async () => {
    const res = await api('/api/analytics');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.insights.length, 10);
    for (const insight of res.body.data.insights) {
      assert.ok(insight.rows.length > 0, `Insight ${insight.id} should have rows`);
      assert.ok(insight.societalLink.length > 0);
    }
  });

  it('GET /api/queries returns all 15 example SQL queries with rows', async () => {
    const res = await api('/api/queries');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 15);
    for (const q of res.body.data) {
      assert.ok(q.rows.length > 0, `Query ${q.id} should return rows`);
    }
  });
});
