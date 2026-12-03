import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import { getAgentDb, closeAgentDb } from '../src/config/agentDb.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function collectDbAudit(db) {
  const collections = await db.listCollections().toArray();
  const rows = [];
  for (const { name } of collections.sort((a, b) => a.name.localeCompare(b.name))) {
    let cs = null;
    try {
      const res = await db
        .collection(name)
        .aggregate([{ $collStats: { storageStats: {}, count: {} } }])
        .toArray();
      cs = res[0];
    } catch {
      cs = null;
    }
    const ss = cs?.storageStats || {};
    const indexes = await db.collection(name).indexes();
    const ttls = indexes
      .filter((i) => typeof i.expireAfterSeconds === 'number')
      .map((i) => `${i.name}(${i.expireAfterSeconds}s)`);

    rows.push({
      collection: name,
      count: cs?.count ?? ss.count ?? 0,
      avgObjBytes: ss.avgObjSize ?? 0,
      dataBytes: ss.size ?? 0,
      storageBytes: ss.storageSize ?? 0,
      indexBytes: ss.totalIndexSize ?? 0,
      ttls,
    });
  }
  return { database: db.databaseName, collections: rows };
}

try {
  await connectDB();
  const mainReport = await collectDbAudit(mongoose.connection.db);
  const agentConn = getAgentDb();
  const agentReport = agentConn?.db ? await collectDbAudit(agentConn.db) : null;

  console.log(JSON.stringify({ main: mainReport, agent: agentReport }, null, 2));
} finally {
  await closeAgentDb();
  await mongoose.disconnect();
}
