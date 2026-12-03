import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';
import mongoose from 'mongoose';
import {
  AgentAuditLog,
  AgentChipsAndTrends,
  AgentConfigVersion,
  AgentKnowledgeEntry,
  closeAgentDb,
} from '../src/models/agent/index.js';
import { loadRepoAgentDefinition } from '../src/copilot/agent/loader.js';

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

export const INITIAL_COPILOT_CONFIG_V1 = loadRepoAgentDefinition();

function stableSignature(def) {
  return JSON.stringify({
    persona: def.persona || '',
    taskAndScope: def.taskAndScope || '',
    answerStyleRules: def.answerStyleRules || '',
    starterChips: def.starterChips || [],
    trendingTopics: def.trendingTopics || [],
    featured: def.featured || [],
    suggestionWeights: def.suggestionWeights || {},
    knowledgeEntries: (def.knowledgeEntries || [])
      .map((e) => ({
        entryId: e.entryId || e.id,
        title: e.title,
        triggers: e.triggers || [],
        answer: e.answer,
        category: e.category || 'general',
        enabled: e.enabled !== false,
        order: e.order || 0,
      }))
      .sort((a, b) => a.order - b.order),
  });
}

/**
 * Idempotent, additive seed for `campus_connect_agent` from repo files.
 * Never deletes existing versions. Inserts as `draft` by default, or `published`
 * only when `publish === true` (`--publish` CLI flag).
 */
export async function seedCopilotConfigFromRepo({ publish = false } = {}) {
  const def = loadRepoAgentDefinition();
  const targetSig = stableSignature(def);

  const latest = await AgentConfigVersion.findOne({}).sort({ version: -1 }).lean();
  if (latest) {
    const [latestKnowledge, latestChips] = await Promise.all([
      AgentKnowledgeEntry.find({ version: latest.version }).sort({ order: 1 }).lean(),
      AgentChipsAndTrends.findOne({ version: latest.version }).lean(),
    ]);
    const latestSig = stableSignature({
      ...latest,
      knowledgeEntries: latestKnowledge,
      starterChips: latestChips?.starterChips || [],
      trendingTopics: latestChips?.trendingTopics || [],
      featured: latestChips?.featured || [],
      suggestionWeights: latestChips?.suggestionWeights || {},
    });

    if (latestSig === targetSig) {
      if (publish && latest.status !== 'published') {
        await AgentConfigVersion.updateMany(
          { status: 'published' },
          { $set: { status: 'archived' } }
        );
        await AgentConfigVersion.findOneAndUpdate(
          { version: latest.version },
          { $set: { status: 'published', publishedAt: new Date() } }
        );
        await AgentAuditLog.create({
          adminId: null,
          action: 'publish',
          version: latest.version,
          summary: `Published existing seeded version ${latest.version}`,
        });
        return { action: 'published_existing', version: latest.version };
      }
      return { action: 'skipped', version: latest.version };
    }
  }

  const nextVersion = (latest?.version || 0) + 1;
  const now = new Date();

  if (publish) {
    await AgentConfigVersion.updateMany(
      { status: 'published' },
      { $set: { status: 'archived' } }
    );
  }

  await AgentConfigVersion.create({
    version: nextVersion,
    status: publish ? 'published' : 'draft',
    persona: def.persona,
    taskAndScope: def.taskAndScope,
    answerStyleRules: def.answerStyleRules,
    publishedAt: publish ? now : null,
  });

  if (def.knowledgeEntries.length > 0) {
    await AgentKnowledgeEntry.insertMany(
      def.knowledgeEntries.map((e, idx) => ({
        version: nextVersion,
        entryId: e.entryId,
        title: e.title,
        triggers: e.triggers || [],
        answer: e.answer,
        category: e.category || 'general',
        enabled: e.enabled !== false,
        order: Number.isFinite(Number(e.order)) ? Number(e.order) : idx,
      }))
    );
  }

  await AgentChipsAndTrends.create({
    version: nextVersion,
    starterChips: def.starterChips,
    trendingTopics: def.trendingTopics,
    featured: def.featured,
    suggestionWeights: def.suggestionWeights,
  });

  await AgentAuditLog.create({
    adminId: null,
    action: 'seed',
    version: nextVersion,
    summary: publish
      ? `Seeded and published version ${nextVersion} from repo`
      : `Seeded draft version ${nextVersion} from repo`,
  });

  return {
    action: publish ? 'seeded_published' : 'seeded_draft',
    version: nextVersion,
  };
}

async function runCli() {
  const publish = process.argv.includes('--publish');
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campus_connect';
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  try {
    const result = await seedCopilotConfigFromRepo({ publish });
    console.log(`Copilot agent seed (${result.action}): version ${result.version}.`);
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
    console.error('Failed to seed Copilot agent config:', err);
    process.exit(1);
  });
}
