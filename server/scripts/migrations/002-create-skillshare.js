import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import SkillPost from '../../src/models/SkillPost.js';
import SkillRequest from '../../src/models/SkillRequest.js';
import SkillSession from '../../src/models/SkillSession.js';

export async function up() {
  console.log('[Migration 002] Ensuring indexes for SkillPost, SkillRequest, and SkillSession...');
  await SkillPost.syncIndexes();
  await SkillRequest.syncIndexes();
  await SkillSession.syncIndexes();
  console.log('[Migration 002] Indexes synced successfully.');
}

export async function down() {
  console.log('[Migration 002 Rollback] Dropping indexes/collections for SkillPost, SkillRequest, and SkillSession...');
  try {
    await mongoose.connection.collection('skillsessions').drop();
    console.log('[Migration 002 Rollback] skillsessions collection dropped.');
  } catch (e) {
    console.log('[Migration 002 Rollback] skillsessions collection could not be dropped:', e.message);
  }

  try {
    await mongoose.connection.collection('skillrequests').drop();
    console.log('[Migration 002 Rollback] skillrequests collection dropped.');
  } catch (e) {
    console.log('[Migration 002 Rollback] skillrequests collection could not be dropped:', e.message);
  }

  try {
    await mongoose.connection.collection('skillposts').drop();
    console.log('[Migration 002 Rollback] skillposts collection dropped.');
  } catch (e) {
    console.log('[Migration 002 Rollback] skillposts collection could not be dropped:', e.message);
  }
}

// Direct execution support
if (process.argv[1]?.endsWith('002-create-skillshare.js')) {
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

