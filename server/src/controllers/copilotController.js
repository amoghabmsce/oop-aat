import mongoose from 'mongoose';
import User from '../models/User.js';
import CopilotConversation from '../models/CopilotConversation.js';
import CopilotMessage from '../models/CopilotMessage.js';
import {
  COPILOT_FALLBACK_TEXT,
  COPILOT_LIMITS,
  COPILOT_REFUSAL_TEXT,
  VALID_KINDS,
} from '../services/copilot/constants.js';
import { cleanPlainText, validateAndGuardChatOutput } from '../services/copilot/guard.js';
import { runChatWithTools } from '../services/copilot/gemini.js';
import {
  checkCooldown,
  detectDeterministicProbe,
  recordStrike,
} from '../services/copilot/strikes.js';
import { hydrateItems } from '../services/copilot/tools.js';
import {
  buildUserContextSummary,
  dismissSuggestion,
  getSuggestions,
} from '../services/copilot/suggestions.js';
import {
  getAdminTrends,
  getOrCreateDraftConfig,
  getPublishedConfig,
  listConfigVersions,
  matchKnowledgeFastPath,
  publishDraftConfig,
  retrieveTopKnowledgeEntries,
  rollbackConfigToVersion,
  saveDraftConfig,
} from '../services/copilot/config.js';
import {
  cancelProfileProposal,
  confirmProfileProposal,
} from '../services/copilot/proposals.js';
import { checkAndIncrementDailyQuota } from '../middleware/copilot.js';

function badRequest(res, code, message, field = null) {
  return res.status(400).json({
    success: false,
    error: {
      code,
      message,
      ...(field && { field }),
    },
  });
}

function notFound(res, message = 'Conversation not found.') {
  return res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message,
    },
  });
}

function encodeCursor(doc) {
  const payload = {
    pinned: Boolean(doc.pinned),
    lastMessageAt: new Date(doc.lastMessageAt).toISOString(),
    id: String(doc._id),
  };
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

function decodeCursor(raw) {
  try {
    const parsed = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    if (
      typeof parsed?.pinned !== 'boolean' ||
      typeof parsed?.lastMessageAt !== 'string' ||
      !mongoose.Types.ObjectId.isValid(parsed?.id)
    ) {
      return null;
    }
    const dt = new Date(parsed.lastMessageAt);
    if (Number.isNaN(dt.getTime())) return null;
    return {
      pinned: parsed.pinned,
      lastMessageAt: dt,
      id: new mongoose.Types.ObjectId(parsed.id),
    };
  } catch {
    return null;
  }
}

async function getOrCreateConversation(userId, conversationId, firstMessageText) {
  if (conversationId !== undefined && conversationId !== null && conversationId !== '') {
    if (
      typeof conversationId !== 'string' ||
      !mongoose.Types.ObjectId.isValid(conversationId)
    ) {
      return { error: 'INVALID_ID' };
    }
    const existing = await CopilotConversation.findOne({
      _id: conversationId,
      ownerId: userId,
    });
    if (!existing) {
      return { error: 'NOT_FOUND' };
    }
    return { conversation: existing };
  }

  const autoTitle =
    cleanPlainText(firstMessageText, COPILOT_LIMITS.TITLE_MAX_LEN) ||
    'New Copilot Search';
  const conversation = await CopilotConversation.create({
    ownerId: userId,
    title: autoTitle,
    pinned: false,
    messageCount: 0,
    lastMessageAt: new Date(),
  });
  return { conversation };
}

function deriveHomeFilter(items = []) {
  if (!Array.isArray(items) || items.length === 0) return null;
  const hasTeam = items.some((i) => i.kind === 'team_post');
  const hasSkill = items.some((i) => i.kind === 'skill_post');
  let type = 'all';
  if (hasTeam && !hasSkill) type = 'team_request';
  else if (hasSkill && !hasTeam) type = 'skill_share';

  const deptCounts = new Map();
  for (const item of items) {
    const dept = item.card?.author?.department || item.card?.department;
    if (dept) deptCounts.set(dept, (deptCounts.get(dept) || 0) + 1);
  }
  let topDept = '';
  let topCount = 0;
  for (const [dept, count] of deptCounts.entries()) {
    if (count > topCount) {
      topDept = dept;
      topCount = count;
    }
  }
  return {
    type,
    ...(topDept && { department: topDept }),
  };
}

function deriveConversationCategory(items = []) {
  if (!Array.isArray(items) || items.length === 0) return null;
  if (items.some((i) => i.kind === 'team_post')) return 'team';
  if (items.some((i) => i.kind === 'skill_post')) return 'tutoring';
  if (items.some((i) => i.kind === 'person')) return 'people';
  return null;
}

const MAX_MESSAGES_PER_CONVERSATION = 200;

async function persistExchange(conversation, userId, userText, assistantPayload, type) {
  const now = new Date();
  const storedItems = (assistantPayload.items || []).map((item) => ({
    kind: item.kind,
    id: new mongoose.Types.ObjectId(item.id),
    reason: String(item.reason || '').slice(0, 100),
  }));

  await CopilotMessage.insertMany([
    {
      conversationId: conversation._id,
      ownerId: userId,
      role: 'user',
      text: String(userText || '').slice(0, 600),
      items: [],
      refineChips: [],
      type: 'normal',
      createdAt: now,
    },
    {
      conversationId: conversation._id,
      ownerId: userId,
      role: 'assistant',
      text: String(assistantPayload.answer || assistantPayload.summary || '').slice(0, 600),
      items: storedItems,
      refineChips: Array.isArray(assistantPayload.refineChips)
        ? assistantPayload.refineChips.slice(0, 6)
        : [],
      type,
      createdAt: new Date(now.getTime() + 1),
    },
  ]);

  const nextCategory = deriveConversationCategory(assistantPayload.items);
  if (nextCategory) {
    conversation.category = nextCategory;
  }
  conversation.messageCount += 2;
  conversation.lastMessageAt = now;

  if (conversation.messageCount > MAX_MESSAGES_PER_CONVERSATION) {
    const excess = conversation.messageCount - MAX_MESSAGES_PER_CONVERSATION;
    const oldest = await CopilotMessage.find({
      conversationId: conversation._id,
      ownerId: userId,
    })
      .sort({ createdAt: 1, _id: 1 })
      .limit(excess)
      .select('_id')
      .lean();
    if (oldest.length > 0) {
      await CopilotMessage.deleteMany({ _id: { $in: oldest.map((m) => m._id) } });
      conversation.messageCount = Math.max(0, conversation.messageCount - oldest.length);
    }
  }

  await conversation.save();
}

/**
 * POST /api/copilot/chat
 */
export async function chat(req, res, next) {
  try {
    const userId = req.user.id;
    const { message, conversationId } = req.body || {};

    // 1. Input validation
    if (typeof message !== 'string') {
      return badRequest(
        res,
        'VALIDATION_ERROR',
        'Message must be a non-empty string.',
        'message'
      );
    }
    const cleanedMessage = cleanPlainText(message);
    if (
      cleanedMessage.length < COPILOT_LIMITS.MESSAGE_MIN_LEN ||
      cleanedMessage.length > COPILOT_LIMITS.MESSAGE_MAX_LEN
    ) {
      return badRequest(
        res,
        'VALIDATION_ERROR',
        `Message must be between ${COPILOT_LIMITS.MESSAGE_MIN_LEN} and ${COPILOT_LIMITS.MESSAGE_MAX_LEN} characters.`,
        'message'
      );
    }

    // 2. Cooldown check
    const cooldown = await checkCooldown(userId);
    if (cooldown.locked) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'COPILOT_COOLDOWN',
          message:
            'Copilot is temporarily unavailable due to repeated out-of-scope requests.',
          retryAfterSeconds: cooldown.retryAfterSeconds,
        },
      });
    }

    // Validate/load or create conversation (ownership enforced)
    const convResult = await getOrCreateConversation(
      userId,
      conversationId,
      cleanedMessage
    );
    if (convResult.error === 'INVALID_ID') {
      return badRequest(res, 'INVALID_ID', 'Invalid conversation ID.', 'conversationId');
    }
    if (convResult.error === 'NOT_FOUND') {
      return notFound(res);
    }
    const { conversation } = convResult;

    // 3. Deterministic pre-filter for obvious injection / probing (before fast path or model)
    if (detectDeterministicProbe(cleanedMessage)) {
      await recordStrike(userId, 'probe', cleanedMessage);
      const refusalReply = {
        type: 'refusal',
        answer: COPILOT_REFUSAL_TEXT,
        summary: COPILOT_REFUSAL_TEXT,
        items: [],
        refineChips: [],
      };
      await persistExchange(
        conversation,
        userId,
        cleanedMessage,
        refusalReply,
        'refusal'
      );
      return res.json({
        success: true,
        data: {
          conversationId: String(conversation._id),
          reply: refusalReply,
        },
      });
    }

    // 4. FAST PATH: match enabled knowledge entries without calling model or consuming daily quota
    const agentConfig = await getPublishedConfig();
    const fastMatch = matchKnowledgeFastPath(cleanedMessage, agentConfig);
    if (fastMatch) {
      const fastReply = {
        type: 'answer',
        answer: fastMatch.answer,
        summary: fastMatch.answer.slice(0, COPILOT_LIMITS.SUMMARY_MAX_LEN),
        items: [],
        refineChips: [],
      };
      await persistExchange(conversation, userId, cleanedMessage, fastReply, 'normal');
      return res.json({
        success: true,
        data: {
          conversationId: String(conversation._id),
          reply: fastReply,
        },
      });
    }

    // 5. Daily model quota check (only when falling through to the model)
    const quota = await checkAndIncrementDailyQuota(userId);
    if (!quota.allowed) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'COPILOT_RATE_LIMIT',
          message: 'Daily Copilot limit reached. Please try again tomorrow.',
          resetAt: quota.resetAt,
        },
      });
    }

    // 6. Load signed-in user's own profile context + top relevant knowledge entries
    const userDoc = await User.findById(userId).lean();
    const userContext = userDoc ? buildUserContextSummary(userDoc) : {};
    const retrievedKnowledge = retrieveTopKnowledgeEntries(
      cleanedMessage,
      agentConfig,
      4
    );

    // 7. Main model call (scope handled inside structured output) + output guard
    let reply = null;
    let messageType = 'normal';

    try {
      const { rawOutput, allowedItemsMap, createdProposal } = await runChatWithTools({
        userMessage: cleanedMessage,
        userContext,
        persona: agentConfig?.persona || '',
        taskAndScope: agentConfig?.taskAndScope || '',
        answerStyleRules: agentConfig?.answerStyleRules || '',
        retrievedKnowledge,
        currentUserId: userId,
      });

      const guarded = validateAndGuardChatOutput(
        rawOutput,
        allowedItemsMap,
        createdProposal
      );
      if (guarded.ok) {
        reply = guarded.data;
        if (guarded.scope === 'abuse') {
          messageType = 'refusal';
          await recordStrike(userId, 'probe', cleanedMessage);
        } else if (guarded.scope === 'off_topic' || reply.type === 'refusal') {
          // Off-topic refusal does NOT create a strike
          messageType = 'refusal';
        }
      } else {
        messageType = 'fallback';
        reply = {
          type: 'answer',
          answer: COPILOT_FALLBACK_TEXT,
          summary: COPILOT_FALLBACK_TEXT,
          items: [],
          refineChips: [],
        };
      }
    } catch (err) {
      console.error('[Copilot] Chat execution failed:', err?.code || err?.message);
      messageType = 'fallback';
      reply = {
        type: 'answer',
        answer: COPILOT_FALLBACK_TEXT,
        summary: COPILOT_FALLBACK_TEXT,
        items: [],
        refineChips: [],
      };
    }

    // 8. Persist & return
    const homeFilter = deriveHomeFilter(reply.items);
    if (homeFilter) {
      reply.homeFilter = homeFilter;
    }
    await persistExchange(conversation, userId, cleanedMessage, reply, messageType);

    return res.json({
      success: true,
      data: {
        conversationId: String(conversation._id),
        reply,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/copilot/suggestions
 */
export async function getCopilotSuggestions(req, res, next) {
  try {
    const userId = req.user.id;
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const result = await getSuggestions(userId, { refresh });
    return res.json({
      success: true,
      data: {
        items: result.items,
        cached: result.cached,
      },
    });
  } catch (err) {
    if (err.code === 'COPILOT_RATE_LIMIT') {
      return res.status(429).json({
        success: false,
        error: {
          code: 'COPILOT_RATE_LIMIT',
          message: err.message,
        },
      });
    }
    next(err);
  }
}

/**
 * POST /api/copilot/suggestions/:kind/:id/dismiss
 */
export async function dismissCopilotSuggestion(req, res, next) {
  try {
    const userId = req.user.id;
    const { kind, id } = req.params;

    if (!VALID_KINDS.includes(kind)) {
      return badRequest(res, 'VALIDATION_ERROR', 'Invalid suggestion kind.', 'kind');
    }
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return badRequest(res, 'INVALID_ID', 'Invalid target ID.', 'id');
    }

    await dismissSuggestion(userId, kind, id);
    return res.json({
      success: true,
      data: { dismissed: true },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/copilot/conversations?search=&pinned=&cursor=
 */
export async function listConversations(req, res, next) {
  try {
    const userId = req.user.id;
    const { search, pinned, category, cursor } = req.query;

    const filter = { ownerId: new mongoose.Types.ObjectId(userId) };

    if (typeof search === 'string' && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.title = new RegExp(escaped, 'i');
    }

    if (pinned === 'true') {
      filter.pinned = true;
    } else if (pinned === 'false') {
      filter.pinned = false;
    }

    if (
      typeof category === 'string' &&
      ['team', 'tutoring', 'people', 'general'].includes(category)
    ) {
      filter.category = category;
    }

    if (typeof cursor === 'string' && cursor.trim()) {
      const decoded = decodeCursor(cursor.trim());
      if (!decoded) {
        return badRequest(res, 'INVALID_CURSOR', 'Invalid pagination cursor.', 'cursor');
      }
      filter.$or = [
        { pinned: { $lt: decoded.pinned } },
        { pinned: decoded.pinned, lastMessageAt: { $lt: decoded.lastMessageAt } },
        {
          pinned: decoded.pinned,
          lastMessageAt: decoded.lastMessageAt,
          _id: { $lt: decoded.id },
        },
      ];
    }

    const limit = COPILOT_LIMITS.CONVERSATION_PAGE_SIZE;
    const docs = await CopilotConversation.find(filter)
      .sort({ pinned: -1, lastMessageAt: -1, _id: -1 })
      .limit(limit + 1)
      .lean();

    const hasMore = docs.length > limit;
    const pageDocs = hasMore ? docs.slice(0, limit) : docs;
    const nextCursor = hasMore ? encodeCursor(pageDocs[pageDocs.length - 1]) : null;

    return res.json({
      success: true,
      data: {
        conversations: pageDocs.map((c) => ({
          id: String(c._id),
          title: c.title,
          pinned: Boolean(c.pinned),
          category: c.category || 'general',
          messageCount: c.messageCount,
          lastMessageAt: c.lastMessageAt ? new Date(c.lastMessageAt).toISOString() : null,
          createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : null,
        })),
        nextCursor,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/copilot/conversations/:id
 */
export async function getConversation(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return badRequest(res, 'INVALID_ID', 'Invalid conversation ID.');
    }

    const conversation = await CopilotConversation.findOne({
      _id: id,
      ownerId: userId,
    }).lean();
    if (!conversation) {
      return notFound(res);
    }

    const messages = await CopilotMessage.find({
      conversationId: id,
      ownerId: userId,
    })
      .sort({ createdAt: 1 })
      .lean();

    const hydratedMessages = await Promise.all(
      messages.map(async (m) => ({
        id: String(m._id),
        role: m.role,
        text: m.text,
        items: await hydrateItems(m.items),
        refineChips: Array.isArray(m.refineChips) ? m.refineChips : [],
        type: m.type,
        createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : null,
      }))
    );

    return res.json({
      success: true,
      data: {
        conversation: {
          id: String(conversation._id),
          title: conversation.title,
          pinned: Boolean(conversation.pinned),
          messageCount: conversation.messageCount,
          lastMessageAt: conversation.lastMessageAt
            ? new Date(conversation.lastMessageAt).toISOString()
            : null,
        },
        messages: hydratedMessages,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/copilot/conversations/:id
 */
export async function updateConversation(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const { title, pinned } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return badRequest(res, 'INVALID_ID', 'Invalid conversation ID.');
    }

    const updates = {};
    if (title !== undefined) {
      if (typeof title !== 'string') {
        return badRequest(res, 'VALIDATION_ERROR', 'Title must be a string.', 'title');
      }
      const cleaned = cleanPlainText(title);
      if (cleaned.length < 1 || cleaned.length > COPILOT_LIMITS.TITLE_MAX_LEN) {
        return badRequest(
          res,
          'VALIDATION_ERROR',
          `Title must be between 1 and ${COPILOT_LIMITS.TITLE_MAX_LEN} characters.`,
          'title'
        );
      }
      updates.title = cleaned;
    }

    if (pinned !== undefined) {
      if (typeof pinned !== 'boolean') {
        return badRequest(res, 'VALIDATION_ERROR', 'Pinned must be a boolean.', 'pinned');
      }
      updates.pinned = pinned;
    }

    if (Object.keys(updates).length === 0) {
      return badRequest(res, 'VALIDATION_ERROR', 'Provide title or pinned to update.');
    }

    const conversation = await CopilotConversation.findOneAndUpdate(
      { _id: id, ownerId: userId },
      { $set: updates },
      { new: true }
    ).lean();

    if (!conversation) {
      return notFound(res);
    }

    return res.json({
      success: true,
      data: {
        conversation: {
          id: String(conversation._id),
          title: conversation.title,
          pinned: Boolean(conversation.pinned),
          messageCount: conversation.messageCount,
          lastMessageAt: conversation.lastMessageAt
            ? new Date(conversation.lastMessageAt).toISOString()
            : null,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/copilot/conversations/:id
 */
export async function deleteConversation(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return badRequest(res, 'INVALID_ID', 'Invalid conversation ID.');
    }

    const deleted = await CopilotConversation.findOneAndDelete({
      _id: id,
      ownerId: userId,
    });
    if (!deleted) {
      return notFound(res);
    }

    await CopilotMessage.deleteMany({ conversationId: id, ownerId: userId });

    return res.json({
      success: true,
      data: { deleted: true },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/copilot/conversations
 */
export async function clearConversations(req, res, next) {
  try {
    const userId = req.user.id;
    await Promise.all([
      CopilotConversation.deleteMany({ ownerId: userId }),
      CopilotMessage.deleteMany({ ownerId: userId }),
    ]);

    return res.json({
      success: true,
      data: { cleared: true },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/copilot/proposals/:id/confirm
 */
export async function confirmProposal(req, res, next) {
  try {
    const result = await confirmProfileProposal(req.params.id, req.user.id);
    return res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/copilot/proposals/:id/cancel
 */
export async function cancelProposal(req, res, next) {
  try {
    const result = await cancelProfileProposal(req.params.id, req.user.id);
    return res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/copilot/admin/config/versions
 */
export async function adminListConfigVersions(req, res, next) {
  try {
    const versions = await listConfigVersions();
    return res.json({
      success: true,
      data: { versions },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/copilot/admin/config/published
 */
export async function adminGetPublishedConfig(req, res, next) {
  try {
    const config = await getPublishedConfig({ forceRefresh: true });
    if (!config) {
      return notFound(res, 'No published Copilot configuration found.');
    }
    return res.json({
      success: true,
      data: { config },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/copilot/admin/config/draft
 */
export async function adminGetDraftConfig(req, res, next) {
  try {
    const config = await getOrCreateDraftConfig(req.user.id);
    return res.json({
      success: true,
      data: { config },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/copilot/admin/config/draft
 */
export async function adminSaveDraftConfig(req, res, next) {
  try {
    const config = await saveDraftConfig(req.user.id, req.body);
    return res.json({
      success: true,
      data: { config },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/copilot/admin/config/publish
 */
export async function adminPublishDraftConfig(req, res, next) {
  try {
    const config = await publishDraftConfig(req.user.id);
    return res.json({
      success: true,
      data: { config },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/copilot/admin/config/rollback/:version
 */
export async function adminRollbackConfig(req, res, next) {
  try {
    const versionNum = Number(req.params.version);
    if (!Number.isInteger(versionNum) || versionNum < 1) {
      return badRequest(
        res,
        'VALIDATION_ERROR',
        'Version must be a positive integer.',
        'version'
      );
    }
    const config = await rollbackConfigToVersion(versionNum, req.user.id);
    return res.json({
      success: true,
      data: { config },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/copilot/admin/trends
 */
export async function adminGetTrends(req, res, next) {
  try {
    const trends = await getAdminTrends();
    return res.json({
      success: true,
      data: { trends },
    });
  } catch (err) {
    next(err);
  }
}
