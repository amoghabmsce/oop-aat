import TeamHistory from '../../models/TeamHistory.js';
import TeamMember from '../../models/TeamMember.js';
import TeamPost from '../../models/TeamPost.js';
import { getTodayInCampusTz } from '../../config/campus.js';

/**
 * Idempotently creates TeamHistory records for all participants (host + admitted members)
 * of a formed team. A "formed team" requires at least 1 admitted non-host member.
 *
 * @param {object} post - TeamPost document or lean object
 * @param {object|null} session - Optional Mongoose ClientSession
 * @returns {Promise<{ created: number, formed: boolean }>}
 */
export async function ensureTeamHistoryForPost(post, session = null) {
  if (!post || !post._id || !post.host_id || post.status === 'draft') {
    return { created: 0, formed: false };
  }
  if (!post.event_date || !/^\d{4}-\d{2}-\d{2}$/.test(post.event_date)) {
    return { created: 0, formed: false };
  }

  const opts = session ? { session } : {};
  const membersQuery = TeamMember.find({
    post_id: post._id,
    status: 'member',
  }).select('user_id');
  if (session) membersQuery.session(session);
  const memberRows = await membersQuery.lean();

  const hostIdStr = String(post.host_id);
  const nonHostMemberIds = memberRows
    .map((m) => String(m.user_id))
    .filter((id) => id && id !== hostIdStr);

  // Rule: a formed team has at least 1 admitted non-host member
  if (nonHostMemberIds.length === 0) {
    return { created: 0, formed: false };
  }

  const allParticipantIds = Array.from(new Set([hostIdStr, ...nonHostMemberIds]));
  const title = String(post.title || 'Team Project').trim().slice(0, 80) || 'Team Project';
  const eventName =
    String(post.event_name || post.title || 'Campus Event').trim().slice(0, 80) ||
    'Campus Event';
  const eventDate = post.event_date;

  let created = 0;
  for (const ownerIdStr of allParticipantIds) {
    const teammateIds = allParticipantIds.filter((id) => id !== ownerIdStr);
    const res = await TeamHistory.updateOne(
      { ownerId: ownerIdStr, postId: post._id },
      {
        $setOnInsert: {
          ownerId: ownerIdStr,
          teammateIds,
          postId: post._id,
          title,
          eventName,
          eventDate,
          createdAt: new Date(),
        },
      },
      { upsert: true, ...opts }
    );
    if (res.upsertedCount > 0) {
      created += 1;
    }
  }

  return { created, formed: true };
}

/**
 * Lazily and idempotently compacts a single user's expired formed teams
 * (where event_date < today in campus TZ) into TeamHistory.
 */
export async function compactUserExpiredTeams(userId) {
  if (!userId) return { created: 0 };
  const today = getTodayInCampusTz();

  const [hostedPosts, memberRows] = await Promise.all([
    TeamPost.find({
      host_id: userId,
      status: { $ne: 'draft' },
      event_date: { $ne: '', $lt: today },
    }).lean(),
    TeamMember.find({ user_id: userId, status: 'member' }).select('post_id').lean(),
  ]);

  const memberPostIds = memberRows.map((m) => m.post_id).filter(Boolean);
  const joinedPosts =
    memberPostIds.length > 0
      ? await TeamPost.find({
          _id: { $in: memberPostIds },
          status: { $ne: 'draft' },
          event_date: { $ne: '', $lt: today },
        }).lean()
      : [];

  const postMap = new Map();
  for (const p of [...hostedPosts, ...joinedPosts]) {
    postMap.set(String(p._id), p);
  }

  let created = 0;
  for (const post of postMap.values()) {
    const res = await ensureTeamHistoryForPost(post);
    created += res.created;
  }

  return { created };
}
