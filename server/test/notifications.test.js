import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../src/app.js';
import Notification from '../src/models/Notification.js';
import User from '../src/models/User.js';
import TeamPost from '../src/models/TeamPost.js';
import SkillPost from '../src/models/SkillPost.js';
import { generateAccessToken } from '../src/utils/token.js';
import {
  NOTIFICATION_PRIORITY_MAP,
  formatNotificationItem,
  notify,
} from '../src/utils/notifications.js';

const USER_A_ID = new mongoose.Types.ObjectId().toString();
const USER_B_ID = new mongoose.Types.ObjectId().toString();

const TOKEN_A = generateAccessToken({
  _id: USER_A_ID,
  id: USER_A_ID,
  email: 'a@college.edu',
  role: 'student',
  name: 'Student A',
});

const TOKEN_B = generateAccessToken({
  _id: USER_B_ID,
  id: USER_B_ID,
  email: 'b@college.edu',
  role: 'student',
  name: 'Student B',
});

function makeRestorer() {
  const patches = [];
  return {
    patch(target, key, fn) {
      const orig = target[key];
      patches.push(() => {
        target[key] = orig;
      });
      target[key] = fn;
    },
    patchReadyState(state = 1) {
      const desc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
      patches.push(() => {
        if (desc) {
          Object.defineProperty(mongoose.connection, 'readyState', desc);
        } else {
          delete mongoose.connection.readyState;
        }
      });
      Object.defineProperty(mongoose.connection, 'readyState', {
        get: () => state,
        configurable: true,
      });
    },
    restore() {
      while (patches.length) patches.pop()();
    },
  };
}

function createQueryChain(result) {
  const chain = {
    sort() {
      return chain;
    },
    limit() {
      return chain;
    },
    select() {
      return chain;
    },
    lean: async () => result,
    exec: async () => result,
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
  return chain;
}

test('Notification schema has 60-day TTL index and priority/tone fields', () => {
  const indexes = Notification.schema.indexes();
  const ttlIndex = indexes.find(
    ([fields, opts]) =>
      fields.created_at === 1 && opts?.expireAfterSeconds === 60 * 24 * 60 * 60
  );
  assert.ok(ttlIndex, '60-day TTL index on created_at must exist');
  assert.ok(Notification.schema.path('priority'));
  assert.ok(Notification.schema.path('tone'));
});

test('notify() maps priority & tone per type, blocks self-notify, and isolates errors', async () => {
  const restorer = makeRestorer();
  const created = [];

  restorer.patchReadyState(1);
  restorer.patch(User, 'findById', () =>
    createQueryChain({ _id: USER_B_ID, name: 'Actor B', avatarUrl: '' })
  );
  restorer.patch(TeamPost, 'findById', () => createQueryChain({ title: 'AI Team' }));
  restorer.patch(SkillPost, 'findById', () => createQueryChain({ title: 'React Help' }));
  restorer.patch(Notification, 'create', async (doc) => {
    created.push(doc);
    return { _id: new mongoose.Types.ObjectId(), ...doc };
  });

  try {
    const expectedTypes = [
      'request_received',
      'request_confirmed',
      'request_declined',
      'request_cancelled',
      'connection_cancelled',
      'session_set_up',
      'session_cancelled',
      'join_request_received',
      'join_request_accepted',
      'join_request_declined',
      'member_removed',
      'team_full',
      'member_left',
    ];

    for (const type of expectedTypes) {
      await notify({
        type,
        postId: new mongoose.Types.ObjectId(),
        userId: USER_A_ID,
        actorId: USER_B_ID,
        // Attempted client-like override must be ignored
        priority: 'important',
        metadata: {
          requestId: new mongoose.Types.ObjectId(),
          sessionId: new mongoose.Types.ObjectId(),
        },
      });
    }

    assert.equal(created.length, expectedTypes.length);
    for (let i = 0; i < expectedTypes.length; i++) {
      const type = expectedTypes[i];
      assert.equal(created[i].priority, NOTIFICATION_PRIORITY_MAP[type].priority);
      assert.equal(created[i].tone, NOTIFICATION_PRIORITY_MAP[type].tone);
      assert.equal(String(created[i].user_id), USER_A_ID);
      assert.ok(created[i].dedupe_key);
    }

    // Self-notification is skipped
    const beforeSelf = created.length;
    await notify({
      type: 'request_received',
      postId: new mongoose.Types.ObjectId(),
      userId: USER_A_ID,
      actorId: USER_A_ID,
    });
    assert.equal(created.length, beforeSelf);

    // Creation failure never throws into caller
    restorer.patch(Notification, 'create', async () => {
      throw new Error('DB write failed');
    });
    await assert.doesNotReject(() =>
      notify({
        type: 'request_received',
        postId: new mongoose.Types.ObjectId(),
        userId: USER_A_ID,
        actorId: USER_B_ID,
      })
    );
  } finally {
    restorer.restore();
  }
});

test('Notifications HTTP API: owner scoping, filters, cursor pagination, unread-count, read/read-all, delete', async () => {
  const restorer = makeRestorer();
  const baseTime = new Date('2026-11-28T10:00:00Z').getTime();

  const docs = [
    {
      _id: new mongoose.Types.ObjectId(),
      user_id: USER_A_ID,
      type: 'request_received',
      priority: 'important',
      tone: 'action-needed',
      actor_id: USER_B_ID,
      ref_type: 'skill_request',
      ref_id: new mongoose.Types.ObjectId(),
      payload: { actorName: 'Bob', postTitle: 'React' },
      created_at: new Date(baseTime + 3000),
      read_at: null,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      user_id: USER_A_ID,
      type: 'join_request_accepted',
      priority: 'normal',
      tone: 'positive',
      actor_id: USER_B_ID,
      ref_type: 'team_post',
      ref_id: new mongoose.Types.ObjectId(),
      payload: { actorName: 'Bob', postTitle: 'Hackathon' },
      created_at: new Date(baseTime + 2000),
      read_at: null,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      user_id: USER_A_ID,
      type: 'member_removed',
      priority: 'important',
      tone: 'negative',
      actor_id: USER_B_ID,
      ref_type: 'team_post',
      ref_id: new mongoose.Types.ObjectId(),
      payload: { actorName: 'Bob', postTitle: 'Old Team' },
      created_at: new Date(baseTime + 1000),
      read_at: new Date(baseTime + 1500),
    },
    {
      _id: new mongoose.Types.ObjectId(),
      user_id: USER_B_ID,
      type: 'request_received',
      priority: 'important',
      tone: 'action-needed',
      actor_id: USER_A_ID,
      ref_type: 'skill_request',
      ref_id: new mongoose.Types.ObjectId(),
      payload: { actorName: 'Alice', postTitle: 'Python' },
      created_at: new Date(baseTime + 4000),
      read_at: null,
    },
  ];

  function matchesFilter(doc, filter) {
    if (filter.user_id && String(doc.user_id) !== String(filter.user_id)) return false;
    if (filter.read_at === null && doc.read_at !== null) return false;
    if (filter.priority && doc.priority !== filter.priority) return false;
    if (filter.$or) {
      const ltDate = filter.$or[0]?.created_at?.$lt;
      if (ltDate && !(doc.created_at < ltDate)) return false;
    }
    return true;
  }

  restorer.patchReadyState(1);
  restorer.patch(Notification, 'find', (filter) => {
    const matched = docs
      .filter((d) => matchesFilter(d, filter))
      .sort((a, b) => b.created_at - a.created_at);
    const chain = {
      sort() {
        return chain;
      },
      limit(n) {
        chain._limit = n;
        return chain;
      },
      lean: async () => matched.slice(0, chain._limit || matched.length),
    };
    return chain;
  });
  restorer.patch(
    Notification,
    'countDocuments',
    async (filter) => docs.filter((d) => matchesFilter(d, filter)).length
  );
  restorer.patch(Notification, 'findOne', async ({ _id, user_id }) => {
    const doc = docs.find(
      (d) => String(d._id) === String(_id) && String(d.user_id) === String(user_id)
    );
    if (!doc) return null;
    return {
      ...doc,
      save: async function () {
        doc.read_at = this.read_at;
        return this;
      },
      toObject: function () {
        return { ...doc };
      },
    };
  });
  restorer.patch(Notification, 'updateMany', async (filter, update) => {
    for (const d of docs) {
      if (matchesFilter(d, filter) && update?.$set?.read_at) {
        d.read_at = update.$set.read_at;
      }
    }
    return { modifiedCount: 1 };
  });
  restorer.patch(Notification, 'findOneAndDelete', async ({ _id, user_id }) => {
    const idx = docs.findIndex(
      (d) => String(d._id) === String(_id) && String(d.user_id) === String(user_id)
    );
    if (idx === -1) return null;
    const [removed] = docs.splice(idx, 1);
    return removed;
  });

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}/api/notifications`;

  try {
    // 1. Unread count
    const countRes = await fetch(`${baseUrl}/unread-count`, {
      headers: { Authorization: `Bearer ${TOKEN_A}` },
    });
    assert.equal(countRes.status, 200);
    assert.deepEqual((await countRes.json()).data, { count: 2, importantCount: 1 });

    // 2. Owner-scoped list & filters + cursor pagination
    const page1 = await fetch(`${baseUrl}?limit=2&filter=all`, {
      headers: { Authorization: `Bearer ${TOKEN_A}` },
    });
    const p1Json = await page1.json();
    assert.equal(p1Json.data.items.length, 2);
    assert.ok(p1Json.data.nextCursor);
    assert.ok(p1Json.data.items.every((i) => i.recipientId === USER_A_ID));

    const importantRes = await fetch(`${baseUrl}?filter=important`, {
      headers: { Authorization: `Bearer ${TOKEN_A}` },
    });
    const impJson = await importantRes.json();
    assert.equal(impJson.data.items.length, 2);
    assert.ok(impJson.data.items.every((i) => i.priority === 'important'));

    const unreadRes = await fetch(`${baseUrl}?filter=unread`, {
      headers: { Authorization: `Bearer ${TOKEN_A}` },
    });
    assert.equal((await unreadRes.json()).data.items.length, 2);

    // 3. Another user's notification returns 404 on read and delete
    const otherId = String(docs[3]._id);
    const otherRead = await fetch(`${baseUrl}/${otherId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${TOKEN_A}` },
    });
    assert.equal(otherRead.status, 404);

    const otherDel = await fetch(`${baseUrl}/${otherId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${TOKEN_A}` },
    });
    assert.equal(otherDel.status, 404);

    // 4. Mark one read
    const ownedId = String(docs[0]._id);
    const readOne = await fetch(`${baseUrl}/${ownedId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${TOKEN_A}` },
    });
    assert.equal(readOne.status, 200);
    assert.equal((await readOne.json()).data.unreadCount, 1);

    // 5. Read-all is idempotent
    const readAll1 = await fetch(`${baseUrl}/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${TOKEN_A}` },
    });
    assert.equal(readAll1.status, 200);
    assert.equal((await readAll1.json()).data.unreadCount, 0);

    const readAll2 = await fetch(`${baseUrl}/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${TOKEN_A}` },
    });
    assert.equal(readAll2.status, 200);

    // 6. Delete owned notification
    const delOwned = await fetch(`${baseUrl}/${ownedId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${TOKEN_A}` },
    });
    assert.equal(delOwned.status, 200);
    assert.equal((await delOwned.json()).data.deleted, true);

    // Format helper exposes safe public fields only
    const formatted = formatNotificationItem(docs[0]);
    assert.equal(formatted.actor.email, undefined);
    assert.equal(formatted.priority, 'normal');
  } finally {
    restorer.restore();
    server.close();
  }
});
