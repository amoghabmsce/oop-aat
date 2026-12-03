import CopilotConversation from '../../models/CopilotConversation.js';
import CopilotMessage from '../../models/CopilotMessage.js';
import CopilotProfileProposal from '../../models/CopilotProfileProposal.js';
import CopilotStrike from '../../models/CopilotStrike.js';
import CopilotSuggestionCache from '../../models/CopilotSuggestionCache.js';
import CopilotSuggestionDismissal from '../../models/CopilotSuggestionDismissal.js';
import CopilotUsage from '../../models/CopilotUsage.js';
import Notification from '../../models/Notification.js';
import Post from '../../models/Post.js';
import Session from '../../models/Session.js';
import SkillPost from '../../models/SkillPost.js';
import SkillRequest from '../../models/SkillRequest.js';
import SkillSession from '../../models/SkillSession.js';
import SuggestionDismissal from '../../models/SuggestionDismissal.js';
import TeamHistory from '../../models/TeamHistory.js';
import TeamMember from '../../models/TeamMember.js';
import TeamPost from '../../models/TeamPost.js';
import { ensureTeamHistoryForPost } from './teamHistoryService.js';

/**
 * Ensures team_history exists for a formed team, then deletes TeamMember rows,
 * the TeamPost, and any copilot suggestion dismissals pointing to it.
 */
export async function cascadeTeamPostDelete(post, session = null) {
  if (!post || !post._id) return;
  const opts = session ? { session } : {};

  // Invariant: write TeamHistory BEFORE removing TeamMember / TeamPost rows
  await ensureTeamHistoryForPost(post, session);

  await Promise.all([
    TeamMember.deleteMany({ post_id: post._id }, opts),
    CopilotSuggestionDismissal.deleteMany(
      { itemKind: 'team_post', itemId: post._id },
      opts
    ),
    TeamPost.deleteOne({ _id: post._id }, opts),
  ]);
}

/**
 * Removes copilot suggestion dismissals pointing to a deleted SkillPost.
 * (SkillRequest detaching/cancellation is handled by caller.)
 */
export async function cascadeSkillPostDelete(postId, session = null) {
  if (!postId) return;
  const opts = session ? { session } : {};
  await CopilotSuggestionDismissal.deleteMany(
    { itemKind: 'skill_post', itemId: postId },
    opts
  );
}

/**
 * Deletes SkillSession linked to a deleted SkillRequest.
 */
export async function cascadeSkillRequestDelete(requestId, session = null) {
  if (!requestId) return;
  const opts = session ? { session } : {};
  await Promise.all([
    SkillSession.deleteMany({ requestId }, opts),
    SkillRequest.deleteOne({ _id: requestId }, opts),
  ]);
}

/**
 * Deletes all user-owned records in the main database for a deleted user.
 * Never touches other users' records or the campus_connect_agent database.
 * Leaves other users' TeamHistory.teammateIds intact so the user resolves as "Former member".
 */
export async function cascadeUserDelete(userId, session = null) {
  if (!userId) return;
  const opts = session ? { session } : {};

  // Ensure TeamHistory exists for any formed teams hosted by this user before deleting their posts
  const hostedPostsQuery = TeamPost.find({ host_id: userId });
  if (session) hostedPostsQuery.session(session);
  const hostedPosts = await hostedPostsQuery.lean();
  for (const post of hostedPosts) {
    await ensureTeamHistoryForPost(post, session);
  }

  const hostedPostIds = hostedPosts.map((p) => p._id);

  // Find SkillRequests involving this user to clean up linked SkillSessions
  const reqQuery = SkillRequest.find({
    $or: [{ fromId: userId }, { toId: userId }],
  }).select('_id');
  if (session) reqQuery.session(session);
  const reqRows = await reqQuery.lean();
  const reqIds = reqRows.map((r) => r._id);

  await Promise.all([
    Session.deleteMany({ userId }, opts),
    Notification.deleteMany({ user_id: userId }, opts),
    SuggestionDismissal.deleteMany(
      { $or: [{ user_id: userId }, { dismissed_user_id: userId }] },
      opts
    ),
    CopilotConversation.deleteMany({ ownerId: userId }, opts),
    CopilotMessage.deleteMany({ ownerId: userId }, opts),
    CopilotProfileProposal.deleteMany({ ownerId: userId }, opts),
    CopilotStrike.deleteMany({ ownerId: userId }, opts),
    CopilotSuggestionCache.deleteMany({ ownerId: userId }, opts),
    CopilotSuggestionDismissal.deleteMany(
      { $or: [{ ownerId: userId }, { itemKind: 'person', itemId: userId }] },
      opts
    ),
    CopilotUsage.deleteMany({ ownerId: userId }, opts),
    TeamHistory.deleteMany({ ownerId: userId }, opts),
    TeamMember.deleteMany(
      {
        $or: [
          { user_id: userId },
          ...(hostedPostIds.length > 0 ? [{ post_id: { $in: hostedPostIds } }] : []),
        ],
      },
      opts
    ),
    TeamPost.deleteMany({ host_id: userId }, opts),
    SkillSession.deleteMany(
      {
        $or: [
          { createdBy: userId },
          ...(reqIds.length > 0 ? [{ requestId: { $in: reqIds } }] : []),
        ],
      },
      opts
    ),
    SkillRequest.deleteMany({ $or: [{ fromId: userId }, { toId: userId }] }, opts),
    SkillPost.deleteMany({ authorId: userId }, opts),
    Post.deleteMany({ authorId: userId }, opts),
  ]);
}
