import mongoose from 'mongoose';
import {
  AgentAuditLog,
  AgentChipsAndTrends,
  AgentConfigVersion,
  AgentKnowledgeEntry,
  isAgentDbReady,
} from '../../models/agent/index.js';
import SkillPost from '../../models/SkillPost.js';
import TeamPost from '../../models/TeamPost.js';
import { sanitizePlainText } from '../../utils/profileValidation.js';

let cachedPublished = null;

function configError(message, field = null, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = 'VALIDATION_ERROR';
  if (field) err.field = field;
  return err;
}

function rejectHtmlOrClean(value, field, maxLen) {
  if (typeof value !== 'string') {
    throw configError(`${field} must be a string.`, field);
  }
  if (/<[^>]+>/.test(value)) {
    throw configError(`${field} must be plain text without HTML.`, field);
  }
  const cleaned = sanitizePlainText(value)
    .replace(/[\x00-\x1F\x7F]/g, ' ')
    .trim();
  if (cleaned.length > maxLen) {
    throw configError(`${field} cannot exceed ${maxLen} characters.`, field);
  }
  return cleaned;
}

function cleanStringList(arr, field, maxItems, maxItemLen) {
  if (!Array.isArray(arr)) {
    throw configError(`${field} must be an array.`, field);
  }
  if (arr.length > maxItems) {
    throw configError(`${field} cannot exceed ${maxItems} items.`, field);
  }
  const out = [];
  for (const item of arr) {
    const cleaned = rejectHtmlOrClean(item, field, maxItemLen);
    if (cleaned && !out.includes(cleaned)) out.push(cleaned);
  }
  return out;
}

export function validateAndSanitizeConfigInput(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw configError('Config payload must be an object.');
  }

  const updates = {};

  if (body.persona !== undefined) {
    updates.persona = rejectHtmlOrClean(body.persona, 'persona', 800);
  }

  if (body.taskAndScope !== undefined) {
    updates.taskAndScope = rejectHtmlOrClean(body.taskAndScope, 'taskAndScope', 1200);
  }

  if (body.answerStyleRules !== undefined) {
    updates.answerStyleRules = rejectHtmlOrClean(
      body.answerStyleRules,
      'answerStyleRules',
      800
    );
  }

  if (body.starterChips !== undefined) {
    updates.starterChips = cleanStringList(body.starterChips, 'starterChips', 12, 80);
  }

  if (body.trendingTopics !== undefined) {
    updates.trendingTopics = cleanStringList(
      body.trendingTopics,
      'trendingTopics',
      10,
      50
    );
  }

  if (body.knowledgeEntries !== undefined) {
    if (!Array.isArray(body.knowledgeEntries) || body.knowledgeEntries.length > 50) {
      throw configError(
        'knowledgeEntries must be an array of at most 50 entries.',
        'knowledgeEntries'
      );
    }
    updates.knowledgeEntries = body.knowledgeEntries.map((entry, idx) => {
      if (!entry || typeof entry !== 'object') {
        throw configError('Each knowledge entry must be an object.', 'knowledgeEntries');
      }
      const entryId = rejectHtmlOrClean(
        entry.entryId || entry.id || `entry-${idx + 1}`,
        'knowledgeEntries.entryId',
        40
      );
      const title = rejectHtmlOrClean(entry.title || '', 'knowledgeEntries.title', 100);
      const answer = rejectHtmlOrClean(
        entry.answer || '',
        'knowledgeEntries.answer',
        600
      );
      if (!title || !answer) {
        throw configError(
          'Each knowledge entry requires title and answer.',
          'knowledgeEntries'
        );
      }
      const triggers = cleanStringList(
        Array.isArray(entry.triggers) ? entry.triggers : [],
        'knowledgeEntries.triggers',
        10,
        80
      );
      const category = rejectHtmlOrClean(
        entry.category || 'general',
        'knowledgeEntries.category',
        40
      );
      return {
        entryId,
        id: entryId,
        title,
        triggers,
        answer,
        category: category || 'general',
        enabled: entry.enabled !== false,
        order: Number.isFinite(Number(entry.order)) ? Number(entry.order) : idx,
      };
    });
  }

  if (body.featured !== undefined) {
    if (!Array.isArray(body.featured) || body.featured.length > 10) {
      throw configError('featured must be an array of at most 10 items.', 'featured');
    }
    updates.featured = body.featured.map((item) => {
      if (
        !item ||
        !['skill_post', 'team_post', 'person'].includes(item.kind) ||
        !mongoose.Types.ObjectId.isValid(item.id)
      ) {
        throw configError('Invalid featured item.', 'featured');
      }
      return {
        kind: item.kind,
        id: new mongoose.Types.ObjectId(item.id),
        label: rejectHtmlOrClean(item.label || '', 'featured.label', 80),
      };
    });
  }

  if (body.suggestionWeights !== undefined) {
    const sw = body.suggestionWeights;
    if (!sw || typeof sw !== 'object' || Array.isArray(sw)) {
      throw configError('suggestionWeights must be an object.', 'suggestionWeights');
    }
    const weights = {};
    for (const key of ['skillMatch', 'teamMatch', 'deptMatch', 'recency']) {
      if (sw[key] !== undefined) {
        const num = Number(sw[key]);
        if (!Number.isFinite(num) || num < 0 || num > 20) {
          throw configError(
            `${key} must be between 0 and 20.`,
            `suggestionWeights.${key}`
          );
        }
        weights[key] = num;
      }
    }
    updates.suggestionWeights = weights;
  }

  return updates;
}

function assembleVersionConfig(versionDoc, knowledgeDocs = [], chipsDoc = null) {
  if (!versionDoc) return null;
  const entries = (knowledgeDocs || [])
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((e) => ({
      entryId: e.entryId || e.id,
      id: e.entryId || e.id,
      title: e.title,
      triggers: e.triggers || [],
      answer: e.answer,
      category: e.category || 'general',
      enabled: e.enabled !== false,
      order: e.order || 0,
    }));

  return {
    _id: versionDoc._id,
    version: versionDoc.version,
    status: versionDoc.status,
    persona: versionDoc.persona,
    taskAndScope: versionDoc.taskAndScope || '',
    answerStyleRules: versionDoc.answerStyleRules || '',
    knowledgeEntries: entries,
    starterChips: chipsDoc?.starterChips || [],
    trendingTopics: chipsDoc?.trendingTopics || [],
    featured: chipsDoc?.featured || [],
    suggestionWeights: chipsDoc?.suggestionWeights || {
      skillMatch: 4,
      teamMatch: 3,
      deptMatch: 1,
      recency: 3,
    },
    updatedBy: versionDoc.updatedBy || null,
    updatedAt: versionDoc.updatedAt || null,
    publishedAt: versionDoc.publishedAt || null,
  };
}

export function invalidateConfigCache() {
  cachedPublished = null;
}

/**
 * Loads and caches the published Copilot agent config from `campus_connect_agent`.
 * Automatically refreshes if the published version changes.
 * This is the ONLY config accessor used by user-facing Copilot routes.
 */
export async function getPublishedConfig({ forceRefresh = false } = {}) {
  const ready = isAgentDbReady();
  if (!ready && !cachedPublished) {
    return null;
  }

  if (!forceRefresh && cachedPublished) {
    if (ready) {
      const latestMeta = await AgentConfigVersion.findOne({ status: 'published' })
        .select('version')
        .lean();
      if (latestMeta && latestMeta.version === cachedPublished.version) {
        return cachedPublished;
      }
    } else {
      return cachedPublished;
    }
  }

  const versionDoc = await AgentConfigVersion.findOne({ status: 'published' }).lean();
  if (!versionDoc) return null;

  const [knowledgeDocs, chipsDoc] = await Promise.all([
    AgentKnowledgeEntry.find({ version: versionDoc.version }).sort({ order: 1 }).lean(),
    AgentChipsAndTrends.findOne({ version: versionDoc.version }).lean(),
  ]);

  const assembled = assembleVersionConfig(versionDoc, knowledgeDocs, chipsDoc);
  cachedPublished = assembled;
  return assembled;
}

/**
 * Sets cached config directly (used in tests).
 */
export function setCachedConfigForTesting(doc) {
  cachedPublished = doc;
}

function normalizeTextForMatch(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Fast-path matcher: matches normalized user message against enabled knowledgeEntries
 * triggers and titles. Returns { entry, answer } on a confident match, or null.
 */
export function matchKnowledgeFastPath(message, config) {
  if (!config || !Array.isArray(config.knowledgeEntries)) return null;
  const normMsg = normalizeTextForMatch(message);
  if (!normMsg) return null;

  const enabled = config.knowledgeEntries
    .filter((e) => e && e.enabled !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  for (const entry of enabled) {
    const candidates = [entry.title, ...(entry.triggers || [])];
    for (const rawTrig of candidates) {
      const trig = normalizeTextForMatch(rawTrig);
      if (!trig) continue;

      if (normMsg === trig) {
        return { entry, answer: entry.answer };
      }

      const words = trig.split(' ');
      if (
        words.length >= 2 &&
        normMsg.includes(trig) &&
        normMsg.length <= trig.length + 25
      ) {
        return { entry, answer: entry.answer };
      }
    }
  }

  return null;
}

/**
 * Retrieves only the top K relevant knowledge entries for the main model prompt
 * (never dumps the entire config).
 */
export function retrieveTopKnowledgeEntries(message, config, limit = 4) {
  if (!config || !Array.isArray(config.knowledgeEntries)) return [];
  const normMsg = normalizeTextForMatch(message);
  const msgTokens = new Set(normMsg.split(' ').filter((w) => w.length >= 2));

  const scored = [];
  for (const entry of config.knowledgeEntries) {
    if (!entry || entry.enabled === false) continue;
    const haystack = normalizeTextForMatch(
      `${entry.title} ${(entry.triggers || []).join(' ')} ${entry.category || ''}`
    );
    let score = 0;
    for (const tok of msgTokens) {
      if (haystack.includes(tok)) score += 1;
    }
    if (score > 0) {
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => ({
    title: s.entry.title,
    category: s.entry.category,
    answer: s.entry.answer,
  }));
}

async function copyKnowledgeAndChipsForVersion(
  targetVersion,
  knowledgeEntries = [],
  chipsData = {}
) {
  if (knowledgeEntries.length > 0) {
    await AgentKnowledgeEntry.insertMany(
      knowledgeEntries.map((e, idx) => ({
        version: targetVersion,
        entryId: e.entryId || e.id || `entry-${idx + 1}`,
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
    version: targetVersion,
    starterChips: chipsData.starterChips || [],
    trendingTopics: chipsData.trendingTopics || [],
    featured: chipsData.featured || [],
    suggestionWeights: chipsData.suggestionWeights || {
      skillMatch: 4,
      teamMatch: 3,
      deptMatch: 1,
      recency: 3,
    },
  });
}

async function recordAudit(adminUserId, action, version, summary) {
  await AgentAuditLog.create({
    adminId: adminUserId || null,
    action,
    version,
    summary: String(summary || '').slice(0, 200),
  });
}

export async function listConfigVersions() {
  return AgentConfigVersion.find({})
    .sort({ version: -1 })
    .select('version status updatedBy updatedAt publishedAt createdAt')
    .lean();
}

export async function getOrCreateDraftConfig(adminUserId) {
  const existingDraft = await AgentConfigVersion.findOne({ status: 'draft' }).lean();
  if (existingDraft) {
    const [knowledgeDocs, chipsDoc] = await Promise.all([
      AgentKnowledgeEntry.find({ version: existingDraft.version })
        .sort({ order: 1 })
        .lean(),
      AgentChipsAndTrends.findOne({ version: existingDraft.version }).lean(),
    ]);
    return assembleVersionConfig(existingDraft, knowledgeDocs, chipsDoc);
  }

  const published = await getPublishedConfig({ forceRefresh: true });
  const latest = await AgentConfigVersion.findOne({})
    .sort({ version: -1 })
    .select('version')
    .lean();
  const nextVersion = (latest?.version || 0) + 1;

  const created = await AgentConfigVersion.create({
    version: nextVersion,
    status: 'draft',
    persona: published?.persona,
    taskAndScope: published?.taskAndScope,
    answerStyleRules: published?.answerStyleRules,
    updatedBy: adminUserId || null,
  });

  await copyKnowledgeAndChipsForVersion(nextVersion, published?.knowledgeEntries || [], {
    starterChips: published?.starterChips || [],
    trendingTopics: published?.trendingTopics || [],
    featured: published?.featured || [],
    suggestionWeights: published?.suggestionWeights,
  });

  const [knowledgeDocs, chipsDoc] = await Promise.all([
    AgentKnowledgeEntry.find({ version: nextVersion }).sort({ order: 1 }).lean(),
    AgentChipsAndTrends.findOne({ version: nextVersion }).lean(),
  ]);

  return assembleVersionConfig(created.toObject(), knowledgeDocs, chipsDoc);
}

export async function saveDraftConfig(adminUserId, rawBody) {
  const updates = validateAndSanitizeConfigInput(rawBody);
  const draft = await getOrCreateDraftConfig(adminUserId);

  const versionFields = { updatedBy: adminUserId || null };
  if (updates.persona !== undefined) versionFields.persona = updates.persona;
  if (updates.taskAndScope !== undefined) {
    versionFields.taskAndScope = updates.taskAndScope;
  }
  if (updates.answerStyleRules !== undefined) {
    versionFields.answerStyleRules = updates.answerStyleRules;
  }

  const updatedVersion = await AgentConfigVersion.findOneAndUpdate(
    { _id: draft._id, status: 'draft' },
    { $set: versionFields },
    { new: true, runValidators: true }
  ).lean();

  if (updates.knowledgeEntries !== undefined) {
    await AgentKnowledgeEntry.deleteMany({ version: draft.version });
    if (updates.knowledgeEntries.length > 0) {
      await AgentKnowledgeEntry.insertMany(
        updates.knowledgeEntries.map((e, idx) => ({
          version: draft.version,
          entryId: e.entryId,
          title: e.title,
          triggers: e.triggers,
          answer: e.answer,
          category: e.category,
          enabled: e.enabled,
          order: Number.isFinite(Number(e.order)) ? Number(e.order) : idx,
        }))
      );
    }
  }

  const chipsFields = {};
  if (updates.starterChips !== undefined) chipsFields.starterChips = updates.starterChips;
  if (updates.trendingTopics !== undefined) {
    chipsFields.trendingTopics = updates.trendingTopics;
  }
  if (updates.featured !== undefined) chipsFields.featured = updates.featured;
  if (updates.suggestionWeights !== undefined) {
    chipsFields.suggestionWeights = updates.suggestionWeights;
  }

  if (Object.keys(chipsFields).length > 0) {
    await AgentChipsAndTrends.findOneAndUpdate(
      { version: draft.version },
      { $set: chipsFields },
      { upsert: true, new: true, runValidators: true }
    );
  }

  await recordAudit(adminUserId, 'draft_save', draft.version, 'Updated draft config');

  const [knowledgeDocs, chipsDoc] = await Promise.all([
    AgentKnowledgeEntry.find({ version: draft.version }).sort({ order: 1 }).lean(),
    AgentChipsAndTrends.findOne({ version: draft.version }).lean(),
  ]);

  return assembleVersionConfig(updatedVersion, knowledgeDocs, chipsDoc);
}

export async function publishDraftConfig(adminUserId) {
  const draft = await AgentConfigVersion.findOne({ status: 'draft' });
  if (!draft) {
    const err = new Error('No draft configuration found to publish.');
    err.statusCode = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const now = new Date();
  await AgentConfigVersion.updateMany(
    { status: 'published' },
    { $set: { status: 'archived' } }
  );

  draft.status = 'published';
  draft.publishedAt = now;
  draft.updatedBy = adminUserId || null;
  await draft.save();

  await recordAudit(
    adminUserId,
    'publish',
    draft.version,
    `Published version ${draft.version}`
  );

  const [knowledgeDocs, chipsDoc] = await Promise.all([
    AgentKnowledgeEntry.find({ version: draft.version }).sort({ order: 1 }).lean(),
    AgentChipsAndTrends.findOne({ version: draft.version }).lean(),
  ]);

  const assembled = assembleVersionConfig(draft.toObject(), knowledgeDocs, chipsDoc);
  cachedPublished = assembled;
  return assembled;
}

export async function rollbackConfigToVersion(versionNum, adminUserId) {
  const target = await AgentConfigVersion.findOne({ version: versionNum }).lean();
  if (!target) {
    const err = new Error(`Config version ${versionNum} not found.`);
    err.statusCode = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }

  const [targetKnowledge, targetChips] = await Promise.all([
    AgentKnowledgeEntry.find({ version: versionNum }).sort({ order: 1 }).lean(),
    AgentChipsAndTrends.findOne({ version: versionNum }).lean(),
  ]);

  const latest = await AgentConfigVersion.findOne({})
    .sort({ version: -1 })
    .select('version')
    .lean();
  const nextVersion = (latest?.version || 0) + 1;
  const now = new Date();

  await AgentConfigVersion.updateMany(
    { status: 'published' },
    { $set: { status: 'archived' } }
  );

  const published = await AgentConfigVersion.create({
    version: nextVersion,
    status: 'published',
    persona: target.persona,
    taskAndScope: target.taskAndScope,
    answerStyleRules: target.answerStyleRules,
    updatedBy: adminUserId || null,
    publishedAt: now,
  });

  await copyKnowledgeAndChipsForVersion(nextVersion, targetKnowledge, {
    starterChips: targetChips?.starterChips || [],
    trendingTopics: targetChips?.trendingTopics || [],
    featured: targetChips?.featured || [],
    suggestionWeights: targetChips?.suggestionWeights,
  });

  await recordAudit(
    adminUserId,
    'rollback',
    nextVersion,
    `Rolled back to version ${versionNum} as version ${nextVersion}`
  );

  invalidateConfigCache();
  return assembleVersionConfig(published.toObject(), targetKnowledge, targetChips);
}

/**
 * Aggregate-only trends for admins (counts only, zero personal data, no scheduler).
 */
export async function getAdminTrends() {
  const [
    openTeamsCount,
    openSkillsCount,
    topSkillCategories,
    topTeamCategories,
    topSkills,
  ] = await Promise.all([
    TeamPost.countDocuments({ status: 'open' }),
    SkillPost.countDocuments({ status: 'open' }),
    SkillPost.aggregate([
      { $match: { status: 'open' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    TeamPost.aggregate([
      { $match: { status: 'open' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    TeamPost.aggregate([
      { $match: { status: 'open' } },
      { $unwind: '$skills' },
      { $group: { _id: { $toLower: '$skills' }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
  ]);

  return {
    openTeamPosts: openTeamsCount,
    openSkillPosts: openSkillsCount,
    topSkillCategories: topSkillCategories.map((c) => ({
      category: c._id,
      count: c.count,
    })),
    topTeamCategories: topTeamCategories.map((c) => ({
      category: c._id,
      count: c.count,
    })),
    topDemandedSkills: topSkills.map((s) => ({ skill: s._id, count: s.count })),
  };
}
