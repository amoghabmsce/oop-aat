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
import TeamMember from '../../src/models/TeamMember.js';

export async function up() {
  console.log('[Migration 001] Ensuring indexes for TeamPost and TeamMember...');
  await TeamPost.syncIndexes();
  await TeamMember.syncIndexes();
  console.log('[Migration 001] Indexes synced successfully.');
}

export async function down() {
  console.log('[Migration 001 Rollback] Dropping indexes/collections for TeamPost and TeamMember...');
  try {
    await mongoose.connection.collection('team_members').drop();
    console.log('[Migration 001 Rollback] team_members collection dropped.');
  } catch (e) {
    console.log('[Migration 001 Rollback] team_members collection could not be dropped:', e.message);
  }

  try {
    await mongoose.connection.collection('team_posts').drop();
    console.log('[Migration 001 Rollback] team_posts collection dropped.');
  } catch (e) {
    console.log('[Migration 001 Rollback] team_posts collection could not be dropped:', e.message);
  }
}

// Direct execution support
if (process.argv[1]?.endsWith('001-create-teammates.js')) {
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

