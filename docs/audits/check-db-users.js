import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';
import mongoose from 'mongoose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../server/.env') });
dotenv.config();

if (process.env.MONGO_URI?.startsWith('mongodb+srv://')) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch {}
}

import User from '../../server/src/models/User.js';
import Session from '../../server/src/models/Session.js';
import { generateAccessToken, generateRefreshToken } from '../../server/src/utils/token.js';

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to DB');

  const users = await User.find({}).select('+password');
  console.log('Total users:', users.length);
  for (const u of users) {
    console.log(`- ${u.name} | ${u.email} | role: ${u.role} | status: ${u.status}`);
  }

  await mongoose.disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
