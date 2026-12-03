import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import User from '../src/models/User.js';
import SkillPost from '../src/models/SkillPost.js';
import TeamPost from '../src/models/TeamPost.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

/**
 * Additive, reversible backfill for indexed lowercase search fields:
 * - User.nameLower
 * - SkillPost.titleLower
 * - TeamPost.titleLower, TeamPost.eventNameLower
 * Dry-run by default (prints counts only). Pass --yes to apply.
 */
export async function runSearchBackfill({ apply = false } = {}) {
  const [usersNeed, skillsNeed, teamsNeed] = await Promise.all([
    User.countDocuments({ $or: [{ nameLower: { $exists: false } }, { nameLower: '' }] }),
    SkillPost.countDocuments({ $or: [{ titleLower: { $exists: false } }, { titleLower: '' }] }),
    TeamPost.countDocuments({
      $or: [
        { titleLower: { $exists: false } },
        { titleLower: '' },
        { eventNameLower: { $exists: false } },
        { eventNameLower: '' },
      ],
    }),
  ]);

  if (!apply) {
    return { mode: 'dry-run', usersNeed, skillsNeed, teamsNeed };
  }

  let usersUpdated = 0;
  for await (const u of User.find({
    $or: [{ nameLower: { $exists: false } }, { nameLower: '' }],
  })) {
    u.nameLower = String(u.name || '').trim().toLowerCase();
    await u.save();
    usersUpdated += 1;
  }

  let skillsUpdated = 0;
  for await (const s of SkillPost.find({
    $or: [{ titleLower: { $exists: false } }, { titleLower: '' }],
  })) {
    s.titleLower = String(s.title || '').trim().toLowerCase();
    await s.save();
    skillsUpdated += 1;
  }

  let teamsUpdated = 0;
  for await (const t of TeamPost.find({
    $or: [
      { titleLower: { $exists: false } },
      { titleLower: '' },
      { eventNameLower: { $exists: false } },
      { eventNameLower: '' },
    ],
  })) {
    t.titleLower = String(t.title || '').trim().toLowerCase();
    t.eventNameLower = String(t.event_name || '').trim().toLowerCase();
    await t.save();
    teamsUpdated += 1;
  }

  return { mode: 'apply', usersUpdated, skillsUpdated, teamsUpdated };
}

const isCli =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isCli) {
  const apply = process.argv.includes('--yes');
  try {
    await connectDB();
    const res = await runSearchBackfill({ apply });
    console.log(JSON.stringify(res, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}
