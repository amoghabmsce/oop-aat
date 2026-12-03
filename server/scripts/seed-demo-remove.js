import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

if (process.env.MONGO_URI?.startsWith('mongodb+srv://')) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch {}
}

import mongoose from 'mongoose';
import User from '../src/models/User.js';
import TeamPost from '../src/models/TeamPost.js';
import TeamMember from '../src/models/TeamMember.js';
import TeamHistory from '../src/models/TeamHistory.js';
import SkillPost from '../src/models/SkillPost.js';
import SkillRequest from '../src/models/SkillRequest.js';
import SkillSession from '../src/models/SkillSession.js';
import Notification from '../src/models/Notification.js';
import SuggestionDismissal from '../src/models/SuggestionDismissal.js';

async function run() {
  if (process.env.NODE_ENV === 'production') {
    console.error('ERROR: Refusing to run demo cleanup in production.');
    process.exit(1);
  }

  if (!process.argv.includes('--yes')) {
    console.error('ERROR: You must pass --yes flag to confirm removing demo data.');
    console.error('Usage: npm run seed:demo:remove -- --yes');
    process.exit(1);
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('ERROR: MONGO_URI is missing from environment.');
    process.exit(1);
  }

  try {
    const parsed = new URL(uri.replace('mongodb+srv://', 'https://').replace('mongodb://', 'http://'));
    console.log(`[Demo Cleanup] Connected to database host: ${parsed.host}`);
  } catch {
    console.log('[Demo Cleanup] Connected to database.');
  }

  await mongoose.connect(uri);

  // 1. Find all demo team posts (title starts with [Demo])
  const demoPosts = await TeamPost.find({ title: { $regex: /^\[Demo\]/ } });
  const demoPostIds = demoPosts.map((p) => p._id);

  // 2. Delete member rows for these posts
  const deletedMembers = await TeamMember.deleteMany({ post_id: { $in: demoPostIds } });

  // 3. Delete demo team posts
  const deletedPosts = await TeamPost.deleteMany({ _id: { $in: demoPostIds } });

  // 4. Find all demo skill posts (title starts with [Demo])
  const demoSkillPosts = await SkillPost.find({ title: { $regex: /^\[Demo\]/ } });
  const demoSkillPostIds = demoSkillPosts.map((p) => p._id);

  // 5. Delete skill requests and sessions for these posts or tied to demo users
  const demoUsers = await User.find({ email: { $regex: /@demo\.invalid$/ } }).select('_id');
  const demoUserIds = demoUsers.map((u) => u._id);

  const demoRequests = await SkillRequest.find({
    $or: [{ postId: { $in: demoSkillPostIds } }, { fromId: { $in: demoUserIds } }, { toId: { $in: demoUserIds } }],
  }).select('_id');
  const demoRequestIds = demoRequests.map((r) => r._id);

  const deletedSessions = await SkillSession.deleteMany({ requestId: { $in: demoRequestIds } });
  const deletedRequests = await SkillRequest.deleteMany({ _id: { $in: demoRequestIds } });
  const deletedSkillPosts = await SkillPost.deleteMany({ _id: { $in: demoSkillPostIds } });

  // 6. Delete notifications and suggestions tied to demo users
  const deletedNotifications = await Notification.deleteMany({
    $or: [{ user_id: { $in: demoUserIds } }, { actor_id: { $in: demoUserIds } }],
  });
  const deletedDismissals = await SuggestionDismissal.deleteMany({
    $or: [{ user_id: { $in: demoUserIds } }, { dismissed_user_id: { $in: demoUserIds } }],
  });

  // 7. Delete demo users (@demo.invalid) and demo team history ([Demo])
  const deletedTeamHistory = await TeamHistory.deleteMany({ title: { $regex: /^\[Demo\]/ } });
  const deletedUsers = await User.deleteMany({ email: { $regex: /@demo\.invalid$/ } });

  console.log(`[Demo Cleanup] Removed ${deletedPosts.deletedCount} demo team posts.`);
  console.log(`[Demo Cleanup] Removed ${deletedMembers.deletedCount} team member rows.`);
  console.log(`[Demo Cleanup] Removed ${deletedTeamHistory.deletedCount} demo past team history entries.`);
  console.log(`[Demo Cleanup] Removed ${deletedSkillPosts.deletedCount} demo skill posts.`);
  console.log(`[Demo Cleanup] Removed ${deletedRequests.deletedCount} demo skill requests.`);
  console.log(`[Demo Cleanup] Removed ${deletedSessions.deletedCount} demo skill sessions.`);
  console.log(`[Demo Cleanup] Removed ${deletedNotifications.deletedCount} demo notifications.`);
  console.log(`[Demo Cleanup] Removed ${deletedDismissals.deletedCount} demo suggestion dismissals.`);
  console.log(`[Demo Cleanup] Removed ${deletedUsers.deletedCount} demo fictional users.`);
  console.log('[Demo Cleanup] Finished successfully.');

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('[Demo Cleanup] Error:', err);
  process.exit(1);
});

