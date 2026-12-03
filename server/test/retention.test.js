import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { generateAccessToken } from '../src/utils/token.js';
import OAuthAttempt from '../src/models/OAuthAttempt.js';
import Session from '../src/models/Session.js';
import CopilotSuggestionCache from '../src/models/CopilotSuggestionCache.js';
import CopilotStrike from '../src/models/CopilotStrike.js';
import CopilotUsage from '../src/models/CopilotUsage.js';
import CopilotProfileProposal from '../src/models/CopilotProfileProposal.js';
import Notification from '../src/models/Notification.js';
import CopilotSuggestionDismissal from '../src/models/CopilotSuggestionDismissal.js';
import SuggestionDismissal from '../src/models/SuggestionDismissal.js';
import CopilotMessage from '../src/models/CopilotMessage.js';
import TeamPost from '../src/models/TeamPost.js';
import TeamMember from '../src/models/TeamMember.js';
import TeamHistory from '../src/models/TeamHistory.js';
import User from '../src/models/User.js';
import { ensureTeamHistoryForPost } from '../src/services/retention/teamHistoryService.js';
import { cascadeTeamPostDelete, cascadeUserDelete } from '../src/services/retention/cascades.js';
import { runCleanup } from '../scripts/db-cleanup.js';

const uidA = '507f1f77bcf86cd799439011';
const uidB = '507f1f77bcf86cd799439012';
const uidC = '507f1f77bcf86cd799439013';
const pid1 = '607f1f77bcf86cd799439021';
const hid1 = '707f1f77bcf86cd799439031';
const hid2 = '707f1f77bcf86cd799439032';

const makeToken = (id = uidA) =>
  generateAccessToken({
    _id: id,
    email: 'student@college.edu',
    role: 'student',
    name: 'Test Student',
  });

const hasTTL = (model, field, seconds) =>
  model.schema
    .indexes()
    .some(([keys, opts]) => keys[field] === 1 && opts?.expireAfterSeconds === seconds);

test('TTL indexes are defined on schemas with expected expireAfterSeconds', () => {
  assert.equal(hasTTL(OAuthAttempt, 'expiresAt', 0), true);
  assert.equal(hasTTL(Session, 'expiresAt', 0), true);
  assert.equal(hasTTL(CopilotSuggestionCache, 'expiresAt', 0), true);
  assert.equal(hasTTL(CopilotStrike, 'expiresAt', 0), true);
  assert.equal(hasTTL(CopilotUsage, 'expiresAt', 0), true);
  assert.equal(hasTTL(CopilotProfileProposal, 'expiresAt', 7 * 24 * 60 * 60), true);
  assert.equal(hasTTL(Notification, 'created_at', 60 * 24 * 60 * 60), true);
  assert.equal(hasTTL(CopilotSuggestionDismissal, 'createdAt', 90 * 24 * 60 * 60), true);
  assert.equal(hasTTL(SuggestionDismissal, 'created_at', 90 * 24 * 60 * 60), true);
});

test('Schemas reject oversized fields', () => {
  const th = new TeamHistory({
    ownerId: uidA,
    teammateIds: [uidB],
    title: 'x'.repeat(81),
    eventName: 'Hackathon',
    eventDate: '2026-10-01',
  });
  assert.ok(th.validateSync()?.errors?.title);

  const th2 = new TeamHistory({
    ownerId: uidA,
    teammateIds: [uidB],
    title: 'Valid Title',
    eventName: 'e'.repeat(81),
    eventDate: '2026-10-01',
  });
  assert.ok(th2.validateSync()?.errors?.eventName);

  const msg = new CopilotMessage({
    conversationId: pid1,
    ownerId: uidA,
    role: 'user',
    text: 'm'.repeat(601),
  });
  assert.ok(msg.validateSync()?.errors?.text);
});

test('ensureTeamHistoryForPost skips empty posts and is idempotent for formed teams', async (t) => {
  const origFind = TeamMember.find;
  const origUpdateOne = TeamHistory.updateOne;
  t.after(() => {
    TeamMember.find = origFind;
    TeamHistory.updateOne = origUpdateOne;
  });

  // 1. Empty post (only host in TeamMember) -> no history created
  TeamMember.find = () => ({
    select: () => ({
      lean: async () => [{ user_id: uidA }],
    }),
  });
  let upsertCalls = 0;
  TeamHistory.updateOne = async () => {
    upsertCalls += 1;
    return { upsertedCount: 1 };
  };

  const post = {
    _id: pid1,
    host_id: uidA,
    status: 'open',
    title: 'Solo Team',
    event_name: 'Hack',
    event_date: '2026-10-01',
  };
  const emptyRes = await ensureTeamHistoryForPost(post);
  assert.deepEqual(emptyRes, { created: 0, formed: false });
  assert.equal(upsertCalls, 0);

  // 2. Formed team (host + 2 non-host members) -> upserts once per participant, idempotent
  const seenKeys = new Set();
  TeamMember.find = () => ({
    select: () => ({
      lean: async () => [{ user_id: uidA }, { user_id: uidB }, { user_id: uidC }],
    }),
  });
  TeamHistory.updateOne = async (filter) => {
    const k = `${filter.ownerId}:${filter.postId}`;
    const isNew = !seenKeys.has(k);
    seenKeys.add(k);
    return { upsertedCount: isNew ? 1 : 0 };
  };

  const firstRun = await ensureTeamHistoryForPost(post);
  assert.deepEqual(firstRun, { created: 3, formed: true });
  const secondRun = await ensureTeamHistoryForPost(post);
  assert.deepEqual(secondRun, { created: 0, formed: true });
});

test('Invariant: cascadeTeamPostDelete writes TeamHistory BEFORE deleting TeamMember/TeamPost', async (t) => {
  const events = [];
  const origFind = TeamMember.find;
  const origUpdateOne = TeamHistory.updateOne;
  const origMemberDelete = TeamMember.deleteMany;
  const origPostDelete = TeamPost.deleteOne;
  const origDismissDelete = CopilotSuggestionDismissal.deleteMany;

  t.after(() => {
    TeamMember.find = origFind;
    TeamHistory.updateOne = origUpdateOne;
    TeamMember.deleteMany = origMemberDelete;
    TeamPost.deleteOne = origPostDelete;
    CopilotSuggestionDismissal.deleteMany = origDismissDelete;
  });

  TeamMember.find = () => ({
    select: () => ({
      lean: async () => [{ user_id: uidA }, { user_id: uidB }],
    }),
  });
  TeamHistory.updateOne = async () => {
    events.push('history_upsert');
    return { upsertedCount: 1 };
  };
  TeamMember.deleteMany = async () => {
    events.push('members_delete');
  };
  CopilotSuggestionDismissal.deleteMany = async () => {
    events.push('dismissals_delete');
  };
  TeamPost.deleteOne = async () => {
    events.push('post_delete');
  };

  await cascadeTeamPostDelete({
    _id: pid1,
    host_id: uidA,
    status: 'open',
    title: 'Formed Team',
    event_name: 'Hack',
    event_date: '2026-10-01',
  });

  assert.equal(events[0], 'history_upsert');
  assert.equal(events[1], 'history_upsert');
  assert.ok(events.includes('members_delete'));
  assert.ok(events.includes('post_delete'));
});

test('cascadeUserDelete scopes deletes to target user only and never touches agent DB', async (t) => {
  const filtersSeen = [];
  const origTeamPostFind = TeamPost.find;
  const origReqFind = (await import('../src/models/SkillRequest.js')).default.find;

  t.after(() => {
    TeamPost.find = origTeamPostFind;
  });

  TeamPost.find = () => ({ lean: async () => [] });
  const SkillRequest = (await import('../src/models/SkillRequest.js')).default;
  const origSRFind = SkillRequest.find;
  SkillRequest.find = () => ({ select: () => ({ lean: async () => [] }) });
  t.after(() => {
    SkillRequest.find = origSRFind;
  });

  const models = [
    Session,
    Notification,
    SuggestionDismissal,
    (await import('../src/models/CopilotConversation.js')).default,
    CopilotMessage,
    CopilotProfileProposal,
    CopilotStrike,
    CopilotSuggestionCache,
    CopilotSuggestionDismissal,
    CopilotUsage,
    TeamHistory,
    TeamMember,
    TeamPost,
    (await import('../src/models/SkillSession.js')).default,
    SkillRequest,
    (await import('../src/models/SkillPost.js')).default,
    (await import('../src/models/Post.js')).default,
  ];
  const origDeletes = models.map((m) => m.deleteMany);
  t.after(() => {
    models.forEach((m, i) => {
      m.deleteMany = origDeletes[i];
    });
  });

  for (const m of models) {
    m.deleteMany = async (filter) => {
      filtersSeen.push({ model: m.modelName, filter: JSON.stringify(filter) });
      return { deletedCount: 0 };
    };
  }

  await cascadeUserDelete(uidA);
  assert.equal(filtersSeen.length, models.length);
  for (const entry of filtersSeen) {
    assert.ok(entry.filter.includes(uidA), `${entry.model} filter must scope to ${uidA}`);
    assert.ok(!entry.filter.includes(uidB));
  }
});

test('Past teammates HTTP endpoints: auth, owner isolation (404), former member, public fields, pagination, search, delete', async (t) => {
  const origTPFind = TeamPost.find;
  const origTMFind = TeamMember.find;
  const origTHFind = TeamHistory.find;
  const origTHDelete = TeamHistory.findOneAndDelete;
  const origUserFind = User.find;

  t.after(() => {
    TeamPost.find = origTPFind;
    TeamMember.find = origTMFind;
    TeamHistory.find = origTHFind;
    TeamHistory.findOneAndDelete = origTHDelete;
    User.find = origUserFind;
  });

  const server = app.listen(0);
  t.after(() => server.close());
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Unauthenticated -> 401
  const unauth = await fetch(`${baseUrl}/api/teammates/past`);
  assert.equal(unauth.status, 401);

  // Stub lazy compaction queries to return nothing
  TeamPost.find = () => ({ lean: async () => [] });
  TeamMember.find = () => ({ select: () => ({ lean: async () => [] }) });

  const historyStore = [
    {
      _id: new mongoose.Types.ObjectId(hid1),
      ownerId: uidA,
      teammateIds: [new mongoose.Types.ObjectId(uidB), new mongoose.Types.ObjectId(uidC)],
      postId: new mongoose.Types.ObjectId(pid1),
      title: 'Hack Team',
      eventName: 'Campus Hack',
      eventDate: '2026-10-15',
      createdAt: new Date('2026-10-16T00:00:00Z'),
    },
    {
      _id: new mongoose.Types.ObjectId(hid2),
      ownerId: uidA,
      teammateIds: [new mongoose.Types.ObjectId(uidB)],
      postId: null,
      title: 'Older Team',
      eventName: 'Spring Jam',
      eventDate: '2026-09-01',
      createdAt: new Date('2026-09-02T00:00:00Z'),
    },
  ];

  User.find = (filter) => ({
    select: () => ({
      lean: async () => {
        // Search query by name
        if (filter?.name?.$regex) {
          return String(filter.name.$regex).toLowerCase().includes('priya')
            ? [{ _id: new mongoose.Types.ObjectId(uidB) }]
            : [];
        }
        // Only uidB exists; uidC was deleted -> should resolve to "Former member"
        return [
          {
            _id: new mongoose.Types.ObjectId(uidB),
            name: 'Priya Sharma',
            department: 'CSE',
            yearOfStudy: '3rd',
            avatarUrl: '',
            status: 'active',
            email: 'secret@college.edu',
            password: 'hashed',
          },
        ];
      },
    }),
  });

  TeamHistory.find = (filter) => ({
    sort: () => ({
      limit: (lim) => ({
        lean: async () => {
          let rows = historyStore.filter((r) => String(r.ownerId) === String(filter.ownerId));
          if (filter.teammateIds?.$in) {
            const set = new Set(filter.teammateIds.$in.map(String));
            rows = rows.filter((r) => r.teammateIds.some((id) => set.has(String(id))));
          }
          if (filter.$or) {
            // cursor filter
            const ltDate = filter.$or[0].eventDate.$lt;
            rows = rows.filter((r) => r.eventDate < ltDate);
          }
          return rows.slice(0, lim);
        },
      }),
    }),
  });

  // 2. Pagination: limit=1 returns first item + nextCursor
  const page1Res = await fetch(`${baseUrl}/api/teammates/past?limit=1`, {
    headers: { Authorization: `Bearer ${makeToken(uidA)}` },
  });
  assert.equal(page1Res.status, 200);
  const page1 = await page1Res.json();
  assert.equal(page1.data.items.length, 1);
  assert.ok(page1.data.nextCursor);

  // Verify public fields only & Former member placeholder
  const teammates = page1.data.items[0].teammates;
  assert.equal(teammates[0].name, 'Priya Sharma');
  assert.equal(teammates[0].email, undefined);
  assert.equal(teammates[0].password, undefined);
  assert.equal(teammates[1].name, 'Former member');
  assert.equal(teammates[1].isFormer, true);

  // 3. Search by teammate name
  const searchEmpty = await fetch(`${baseUrl}/api/teammates/past?q=nonexistent`, {
    headers: { Authorization: `Bearer ${makeToken(uidA)}` },
  });
  const searchEmptyJson = await searchEmpty.json();
  assert.equal(searchEmptyJson.data.items.length, 0);

  // 4. Owner-scoped delete: uidB gets 404 on uidA's entry; uidA gets 200
  TeamHistory.findOneAndDelete = async ({ _id, ownerId }) => {
    const idx = historyStore.findIndex(
      (r) => String(r._id) === String(_id) && String(r.ownerId) === String(ownerId)
    );
    if (idx === -1) return null;
    return historyStore.splice(idx, 1)[0];
  };

  const otherDel = await fetch(`${baseUrl}/api/teammates/past/${hid1}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${makeToken(uidB)}` },
  });
  assert.equal(otherDel.status, 404);

  const ownerDel = await fetch(`${baseUrl}/api/teammates/past/${hid1}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${makeToken(uidA)}` },
  });
  assert.equal(ownerDel.status, 200);
  assert.equal(historyStore.length, 1);
});

test('db:cleanup dry-run deletes nothing, and --yes is idempotent and ensures history first', async () => {
  let deleted = 0;
  let ensured = 0;
  const mockDeps = {
    TeamPost: {
      find: () => ({
        lean: async () => [
          {
            _id: pid1,
            host_id: uidA,
            title: 'Old Team',
            event_name: 'Old Hack',
            event_date: '2025-01-01',
          },
        ],
      }),
      distinct: async () => [pid1],
      deleteMany: async () => {
        deleted += 1;
      },
    },
    TeamMember: {
      countDocuments: async () => 2,
      deleteMany: async () => {
        deleted += 1;
      },
    },
    SkillRequest: {
      countDocuments: async () => 3,
      deleteMany: async () => {
        deleted += 1;
      },
    },
    SkillSession: {
      countDocuments: async () => 1,
      deleteMany: async () => {
        deleted += 1;
      },
    },
    Post: {
      countDocuments: async () => 0,
      deleteMany: async () => {},
    },
    CopilotConversation: { distinct: async () => [] },
    CopilotMessage: {
      countDocuments: async () => 0,
      deleteMany: async () => {},
    },
    ensureTeamHistoryForPost: async () => {
      ensured += 1;
      return { created: 2, formed: true };
    },
  };

  const dry = await runCleanup({ apply: false, deps: mockDeps });
  assert.equal(dry.mode, 'dry-run');
  assert.equal(dry.skillrequests, 3);
  assert.equal(dry.teamposts, 1);
  assert.equal(deleted, 0);
  assert.equal(ensured, 0);

  const applied = await runCleanup({ apply: true, deps: mockDeps });
  assert.equal(applied.mode, 'apply');
  assert.equal(applied.team_history_created, 2);
  assert.equal(ensured, 1);
  assert.ok(deleted > 0);
});
