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
import Notification from '../../src/models/Notification.js';
import SuggestionDismissal from '../../src/models/SuggestionDismissal.js';

export async function up() {
  console.log('[Migration 004] Ensuring indexes for Notification and SuggestionDismissal...');
  await Notification.syncIndexes();
  await SuggestionDismissal.syncIndexes();
  console.log('[Migration 004] Indexes synced successfully.');
}

export async function down() {
  console.log('[Migration 004 Rollback] Dropping indexes/collections for Notification and SuggestionDismissal...');
  try {
    await mongoose.connection.collection('notifications').drop();
    console.log('[Migration 004 Rollback] notifications collection dropped.');
  } catch (e) {
    console.log('[Migration 004 Rollback] notifications collection could not be dropped:', e.message);
  }

  try {
    await mongoose.connection.collection('suggestion_dismissals').drop();
    console.log('[Migration 004 Rollback] suggestion_dismissals collection dropped.');
  } catch (e) {
    console.log('[Migration 004 Rollback] suggestion_dismissals collection could not be dropped:', e.message);
  }
}

// Direct execution support
if (process.argv[1]?.endsWith('004-create-home-notifications.js')) {
  const isDown = process.argv.includes('--down');
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('MONGO_URI is missing from environment.');
    process.exit(1);
  }

  mongoose
    .connect(uri)
    .then(async () => {
      console.log('Connected to MongoDB. Running migration...');
      if (isDown) {
        await down();
      } else {
        await up();
      }
      await mongoose.disconnect();
      console.log('Migration execution complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}

