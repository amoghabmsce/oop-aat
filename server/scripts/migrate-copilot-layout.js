import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';
import mongoose from 'mongoose';
import { closeAgentDb, getAgentDb } from '../src/config/agentDb.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

if (process.env.MONGO_URI?.startsWith('mongodb+srv://')) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch {
    // Ignore DNS override failures
  }
}

const USER_COLLECTION_MAP = [
  {
    source: 'copilotconversations',
    target: 'copilot_conversations',
    transform: (doc) => {
      const { userId, ...rest } = doc;
      return { ...rest, ownerId: doc.ownerId || userId };
    },
  },
  {
    source: 'copilotmessages',
    target: 'copilot_messages',
    transform: (doc) => {
      const { userId, ...rest } = doc;
      return { ...rest, ownerId: doc.ownerId || userId };
    },
  },
  {
    source: 'copilotprofileproposals',
    target: 'copilot_proposals',
    transform: (doc) => ({ ...doc }),
  },
  {
    source: 'copilotstrikes',
    target: 'copilot_strikes',
    transform: (doc) => {
      const { userId, ...rest } = doc;
      return {
        ...rest,
        ownerId: doc.ownerId || userId,
        expiresAt: doc.expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000),
      };
    },
  },
  {
    source: 'copilotusages',
    target: 'copilot_usages',
    transform: (doc) => {
      const { userId, dateKey, ...rest } = doc;
      return {
        ...rest,
        ownerId: doc.ownerId || userId,
        day: doc.day || dateKey,
      };
    },
  },
  {
    source: 'copilotsuggestioncaches',
    target: 'copilot_suggestion_caches',
    transform: (doc) => {
      const { userId, ...rest } = doc;
      return { ...rest, ownerId: doc.ownerId || userId };
    },
  },
  {
    source: 'copilotsuggestiondismissals',
    target: 'copilot_suggestion_dismissals',
    transform: (doc) => {
      const { userId, kind, targetId, ...rest } = doc;
      return {
        ...rest,
        ownerId: doc.ownerId || userId,
        itemKind: doc.itemKind || kind,
        itemId: doc.itemId || targetId,
      };
    },
  },
];

async function countCollection(db, name) {
  const collections = await db.listCollections({ name }).toArray();
  if (collections.length === 0) return 0;
  return db.collection(name).countDocuments();
}

export async function runMigration({ mainDb, agentDb, mode = 'dry-run' }) {
  const report = {
    mode,
    agent: { sourceCount: 0, targetVersionsCount: 0, copiedVersions: 0 },
    user: [],
    verifyIssues: [],
  };

  const agentSourceCount = await countCollection(mainDb, 'copilotagentconfigs');
  const agentTargetCount = await countCollection(agentDb, 'agent_config_versions');
  report.agent.sourceCount = agentSourceCount;
  report.agent.targetVersionsCount = agentTargetCount;

  if (mode === 'apply' && agentSourceCount > 0) {
    const legacyConfigs = await mainDb
      .collection('copilotagentconfigs')
      .find({})
      .toArray();
    for (const cfg of legacyConfigs) {
      const version = cfg.version;
      const existing = await agentDb
        .collection('agent_config_versions')
        .findOne({ version });
      if (!existing) {
        await agentDb.collection('agent_config_versions').insertOne({
          version,
          status: cfg.status || 'archived',
          persona: cfg.persona || '',
          taskAndScope: cfg.taskAndScope || '',
          answerStyleRules: cfg.answerStyleRules || '',
          updatedBy: cfg.updatedBy || null,
          publishedAt: cfg.publishedAt || null,
          createdAt: cfg.createdAt || new Date(),
          updatedAt: cfg.updatedAt || new Date(),
        });

        const entries = Array.isArray(cfg.knowledgeEntries) ? cfg.knowledgeEntries : [];
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i];
          await agentDb.collection('agent_knowledge_entries').updateOne(
            { version, entryId: e.entryId || e.id || `entry-${i + 1}` },
            {
              $setOnInsert: {
                version,
                entryId: e.entryId || e.id || `entry-${i + 1}`,
                title: e.title,
                triggers: e.triggers || [],
                answer: e.answer,
                category: e.category || 'general',
                enabled: e.enabled !== false,
                order: Number.isFinite(Number(e.order)) ? Number(e.order) : i,
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            },
            { upsert: true }
          );
        }

        await agentDb.collection('agent_chips_and_trends').updateOne(
          { version },
          {
            $setOnInsert: {
              version,
              starterChips: cfg.starterChips || [],
              trendingTopics: cfg.trendingTopics || [],
              featured: cfg.featured || [],
              suggestionWeights: cfg.suggestionWeights || {
                skillMatch: 4,
                teamMatch: 3,
                deptMatch: 1,
                recency: 3,
              },
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          },
          { upsert: true }
        );

        await agentDb.collection('agent_audit_log').insertOne({
          adminId: cfg.updatedBy || null,
          action: 'seed',
          version,
          summary: `Migrated version ${version} from legacy copilotagentconfigs`,
          createdAt: new Date(),
        });

        report.agent.copiedVersions += 1;
      }
    }
    report.agent.targetVersionsCount = await countCollection(
      agentDb,
      'agent_config_versions'
    );
  }

  for (const mapping of USER_COLLECTION_MAP) {
    const srcCount = await countCollection(mainDb, mapping.source);
    let tgtCount = await countCollection(mainDb, mapping.target);
    let copied = 0;

    if (mode === 'apply' && srcCount > 0) {
      const docs = await mainDb.collection(mapping.source).find({}).toArray();
      for (const doc of docs) {
        const mapped = mapping.transform(doc);
        const res = await mainDb
          .collection(mapping.target)
          .updateOne({ _id: mapped._id }, { $setOnInsert: mapped }, { upsert: true });
        if (res.upsertedCount > 0) copied += 1;
      }
      tgtCount = await countCollection(mainDb, mapping.target);
    }

    if (mode === 'verify') {
      if (srcCount > tgtCount) {
        report.verifyIssues.push(
          `${mapping.target}: target count (${tgtCount}) < source count (${srcCount})`
        );
      }
      if (tgtCount > 0) {
        const missingOwner = await mainDb
          .collection(mapping.target)
          .countDocuments({ ownerId: { $exists: false } });
        if (missingOwner > 0) {
          report.verifyIssues.push(
            `${mapping.target}: ${missingOwner} documents missing ownerId`
          );
        }
      }
    }

    report.user.push({
      source: mapping.source,
      target: mapping.target,
      sourceCount: srcCount,
      targetCount: tgtCount,
      copied,
    });
  }

  return report;
}

async function runCli() {
  const args = process.argv.slice(2);
  const mode = args.includes('--apply')
    ? 'apply'
    : args.includes('--verify')
      ? 'verify'
      : 'dry-run';

  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campus_connect';
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  try {
    const mainDb = mongoose.connection.db;
    const agentConn = getAgentDb();
    const agentDb = agentConn.db || agentConn.getClient().db('campus_connect_agent');
    const report = await runMigration({ mainDb, agentDb, mode });

    console.log(`[Copilot Migration] Mode: ${report.mode}`);
    console.log(
      `  Agent DB: copilotagentconfigs=${report.agent.sourceCount} -> agent_config_versions=${report.agent.targetVersionsCount} (copied=${report.agent.copiedVersions})`
    );
    for (const row of report.user) {
      console.log(
        `  ${row.source}=${row.sourceCount} -> ${row.target}=${row.targetCount} (copied=${row.copied})`
      );
    }
    if (mode === 'verify') {
      if (report.verifyIssues.length > 0) {
        console.error('Verification issues:', report.verifyIssues);
        process.exitCode = 1;
      } else {
        console.log('Verification passed: counts and ownerId checks OK.');
      }
    }
  } finally {
    await closeAgentDb();
    await mongoose.disconnect();
  }
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  runCli().catch((err) => {
    console.error('Copilot migration failed:', err);
    process.exit(1);
  });
}
