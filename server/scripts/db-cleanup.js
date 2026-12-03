import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import TeamPost from '../src/models/TeamPost.js';
import TeamMember from '../src/models/TeamMember.js';
import SkillRequest from '../src/models/SkillRequest.js';
import SkillSession from '../src/models/SkillSession.js';
import Post from '../src/models/Post.js';
import CopilotConversation from '../src/models/CopilotConversation.js';
import CopilotMessage from '../src/models/CopilotMessage.js';
import { ensureTeamHistoryForPost } from '../src/services/retention/teamHistoryService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Computes (and optionally deletes with apply=true) stale/orphaned records.
 * Never touches users, confirmed skillrequests, team_history, or campus_connect_agent.
 */
export async function runCleanup({
  apply = false,
  now = new Date(),
  deps = {},
} = {}) {
  const M = {
    TeamPost: deps.TeamPost || TeamPost,
    TeamMember: deps.TeamMember || TeamMember,
    SkillRequest: deps.SkillRequest || SkillRequest,
    SkillSession: deps.SkillSession || SkillSession,
    Post: deps.Post || Post,
    CopilotConversation: deps.CopilotConversation || CopilotConversation,
    CopilotMessage: deps.CopilotMessage || CopilotMessage,
    ensureHistory: deps.ensureTeamHistoryForPost || ensureTeamHistoryForPost,
  };

  const d90 = new Date(now.getTime() - 90 * DAY_MS);
  const d180 = new Date(now.getTime() - 180 * DAY_MS);
  const d180Str = d180.toISOString().slice(0, 10);

  const skillRequestsFilter = {
    status: { $in: ['declined', 'cancelled'] },
    updatedAt: { $lt: d90 },
  };
  const skillSessionsFilter = {
    $or: [
      { status: 'cancelled', updatedAt: { $lt: d180 } },
      { endAt: { $lt: d180 } },
    ],
  };
  const oldTeamPostsFilter = {
    status: { $ne: 'draft' },
    event_date: { $ne: '', $lt: d180Str },
  };
  const oldPostsFilter = { createdAt: { $lt: d180 } };

  const oldTeamPosts = await M.TeamPost.find(oldTeamPostsFilter).lean();
  const oldTeamPostIds = oldTeamPosts.map((p) => p._id);

  const allTeamPostIds = await M.TeamPost.distinct('_id');
  const allConvIds = await M.CopilotConversation.distinct('_id');

  const orphanMembersFilter = { post_id: { $nin: allTeamPostIds } };
  const orphanMessagesFilter = { conversationId: { $nin: allConvIds } };

  const summary = {
    mode: apply ? 'apply' : 'dry-run',
    skillrequests: await M.SkillRequest.countDocuments(skillRequestsFilter),
    skillsessions: await M.SkillSession.countDocuments(skillSessionsFilter),
    teamposts: oldTeamPosts.length,
    teammembers_expired:
      oldTeamPostIds.length > 0
        ? await M.TeamMember.countDocuments({ post_id: { $in: oldTeamPostIds } })
        : 0,
    teammembers_orphan: await M.TeamMember.countDocuments(orphanMembersFilter),
    posts: await M.Post.countDocuments(oldPostsFilter),
    copilot_messages_orphan: await M.CopilotMessage.countDocuments(orphanMessagesFilter),
    team_history_created: 0,
  };

  if (!apply) {
    return summary;
  }

  // Invariant: ensure team_history exists for every formed team before any deletion
  for (const post of oldTeamPosts) {
    const res = await M.ensureHistory(post);
    summary.team_history_created += res.created || 0;
  }

  await M.SkillRequest.deleteMany(skillRequestsFilter);
  await M.SkillSession.deleteMany(skillSessionsFilter);
  if (oldTeamPostIds.length > 0) {
    await M.TeamMember.deleteMany({ post_id: { $in: oldTeamPostIds } });
    await M.TeamPost.deleteMany({ _id: { $in: oldTeamPostIds } });
  }
  await M.TeamMember.deleteMany(orphanMembersFilter);
  await M.Post.deleteMany(oldPostsFilter);
  await M.CopilotMessage.deleteMany(orphanMessagesFilter);

  return summary;
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  const apply = process.argv.includes('--yes');
  try {
    await connectDB();
    const result = await runCleanup({ apply });
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}
