import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

if (process.env.MONGO_URI?.startsWith('mongodb+srv://')) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch {}
}

import mongoose from 'mongoose';
import TeamPost from '../../src/models/TeamPost.js';

export async function up() {
  console.log('[Migration 003] Upgrading TeamPost schema, indexes, and existing documents...');
  await TeamPost.syncIndexes();

  // Normalize legacy category and event_mode on existing documents
  const posts = await TeamPost.find({});
  let updatedCount = 0;

  for (const post of posts) {
    let changed = false;

    if (!['project', 'hackathon', 'competition', 'study_group'].includes(post.category)) {
      post.category = 'project';
      changed = true;
    }

    if (!['campus', 'online', 'hybrid'].includes(post.event_mode)) {
      post.event_mode = 'campus';
      changed = true;
    }

    if (Array.isArray(post.roles) && post.roles.some((r) => typeof r === 'string' || !r.skills)) {
      post.roles = post.roles.map((r) => {
        if (typeof r === 'string') {
          return { name: r.slice(0, 24), skills: [] };
        }
        return {
          name: String(r.name || '').slice(0, 24),
          skills: Array.isArray(r.skills) ? r.skills.slice(0, 5) : [],
        };
      });
      changed = true;
    }

    if (changed) {
      await post.save();
      updatedCount++;
    }
  }

  console.log(`[Migration 003] Finished upgrading. ${updatedCount} posts normalized.`);
}

export async function down() {
  console.log('[Migration 003 Rollback] Reverting indexes and converting roles back to string names...');
  try {
    await mongoose.connection.collection('team_posts').dropIndex('category_1_created_at_-1');
    console.log('[Migration 003 Rollback] category_1_created_at_-1 index dropped.');
  } catch (e) {
    console.log('[Migration 003 Rollback] Index drop notice:', e.message);
  }

  const posts = await TeamPost.find({});
  let rolledBackCount = 0;

  for (const post of posts) {
    if (Array.isArray(post.roles) && post.roles.length > 0 && typeof post.roles[0] === 'object') {
      const stringRoles = post.roles.map((r) => r.name || String(r));
      await TeamPost.collection.updateOne(
        { _id: post._id },
        { $set: { roles: stringRoles } }
      );
      rolledBackCount++;
    }
  }

  console.log(`[Migration 003 Rollback] Finished rollback. ${rolledBackCount} posts reverted.`);
}

// Direct execution support
if (process.argv[1]?.endsWith('003-upgrade-teammates.js')) {
  const isDown = process.argv.includes('--down');
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('MONGO_URI is missing from environment.');
    process.exit(1);
  }

  await mongoose.connect(uri);
  try {
    if (isDown) {
      await down();
    } else {
      await up();
    }
  } finally {
    await mongoose.disconnect();
  }
}

