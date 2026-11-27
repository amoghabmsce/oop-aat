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
import { classifyScope, runChatWithTools } from '../services/copilot/gemini.js';
import { checkCooldown, detectDeterministicProbe, recordStrike } from '../services/copilot/strikes.js';
import { hydrateItems } from '../services/copilot/tools.js';
import {
  buildUserContextSummary,
  dismissSuggestion,
  getSuggestions,
} from '../services/copilot/suggestions.js';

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
    if (typeof conversationId !== 'string' || !mongoose.Types.ObjectId.isValid(conversationId)) {
      return { error: 'INVALID_ID' };
    }
    const existing = await CopilotConversation.findOne({ _id: conversationId, userId });
    if (!existing) {
      return { error: 'NOT_FOUND' };
    }
    return { conversation: existing };
  }

  const autoTitle =
    cleanPlainText(firstMessageText, COPILOT_LIMITS.TITLE_MAX_LEN) || 'New Copilot Search';
  const conversation = await CopilotConversation.create({
    userId,
    title: autoTitle,
    pinned: false,
    messageCount: 0,
    lastMessageAt: new Date(),
  });
  return { conversation };
}

async function persistExchange(conversation, userId, userText, assistantPayload, type) {
  const now = new Date();
  const storedItems = (assistantPayload.items || []).map((item) => ({
    kind: item.kind,
    id: new mongoose.Types.ObjectId(item.id),
    reason: item.reason || '',
  }));

  await CopilotMessage.insertMany([
    {
      conversationId: conversation._id,
      userId,
      role: 'user',
      text: userText,
      items: [],
      refineChips: [],
      type: 'normal',
      createdAt: now,
    },
    {
      conversationId: conversation._id,
      userId,
      role: 'assistant',
      text: assistantPayload.summary,
      items: storedItems,
      refineChips: assistantPayload.refineChips || [],
      type,
      createdAt: new Date(now.getTime() + 1),
    },
  ]);

  conversation.messageCount += 2;
  conversation.lastMessageAt = now;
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
      return badRequest(res, 'VALIDATION_ERROR', 'Message must be a non-empty string.', 'message');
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
          message: 'Copilot is temporarily unavailable due to repeated out-of-scope requests.',
          retryAfterSeconds: cooldown.retryAfterSeconds,
        },
      });
    }

    // Validate/load or create conversation (ownership enforced)
    const convResult = await getOrCreateConversation(userId, conversationId, cleanedMessage);
    if (convResult.error === 'INVALID_ID') {
      return badRequest(res, 'INVALID_ID', 'Invalid conversation ID.', 'conversationId');
    }
    if (convResult.error === 'NOT_FOUND') {
      return notFound(res);
    }
    const { conversation } = convResult;

    // 3. Scope gate (deterministic probe check first, then scope classifier)
    let scope = detectDeterministicProbe(cleanedMessage) ? 'probe' : null;
    if (!scope) {
      try {
        scope = await classifyScope(cleanedMessage);
      } catch (err) {
        console.error('[Copilot] Scope classification failed:', err?.code || err?.message);
        const fallbackReply = {
          summary: COPILOT_FALLBACK_TEXT,
          items: [],
          refineChips: [],
        };
        await persistExchange(conversation, userId, cleanedMessage, fallbackReply, 'fallback');
        return res.json({
          success: true,
          data: {
            conversationId: String(conversation._id),
            reply: fallbackReply,
          },
        });
      }
    }

    if (scope === 'out_of_scope' || scope === 'probe') {
      await recordStrike(userId, scope, cleanedMessage);
      const refusalReply = {
        summary: COPILOT_REFUSAL_TEXT,
        items: [],
        refineChips: [],
      };
      await persistExchange(conversation, userId, cleanedMessage, refusalReply, 'refusal');
      return res.json({
        success: true,
        data: {
          conversationId: String(conversation._id),
          reply: refusalReply,
        },
      });
    }

    // 4. Load signed-in user's own profile context (never other users' private data)
    const userDoc = await User.findById(userId).lean();
    const userContext = userDoc ? buildUserContextSummary(userDoc) : {};

    // 5. Main call with server-defined tools + 6. Structured output + 7. Output guard
    let reply = null;
    let messageType = 'normal';

    try {
      const { rawOutput, allowedItemsMap } = await runChatWithTools({
        userMessage: cleanedMessage,
        userContext,
        currentUserId: userId,
      });

      const guarded = validateAndGuardChatOutput(rawOutput, allowedItemsMap);
      if (guarded.ok) {
        reply = guarded.data;
      } else {
        messageType = 'fallback';
        reply = {
          summary: COPILOT_FALLBACK_TEXT,
          items: [],
          refineChips: [],
        };
      }
    } catch (err) {
      console.error('[Copilot] Chat execution failed:', err?.code || err?.message);
      messageType = 'fallback';
      reply = {
        summary: COPILOT_FALLBACK_TEXT,
        items: [],
        refineChips: [],
      };
    }

    // 8. Persist & return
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
    const { search, pinned, cursor } = req.query;

    const filter = { userId: new mongoose.Types.ObjectId(userId) };

    if (typeof search === 'string' && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.title = new RegExp(escaped, 'i');
    }

    if (pinned === 'true') {
      filter.pinned = true;
    } else if (pinned === 'false') {
      filter.pinned = false;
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

    const conversation = await CopilotConversation.findOne({ _id: id, userId }).lean();
    if (!conversation) {
      return notFound(res);
    }

    const messages = await CopilotMessage.find({ conversationId: id, userId })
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
      { _id: id, userId },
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

    const deleted = await CopilotConversation.findOneAndDelete({ _id: id, userId });
    if (!deleted) {
      return notFound(res);
    }

    await CopilotMessage.deleteMany({ conversationId: id, userId });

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
      CopilotConversation.deleteMany({ userId }),
      CopilotMessage.deleteMany({ userId }),
    ]);

    return res.json({
      success: true,
      data: { cleared: true },
    });
  } catch (err) {
    next(err);
  }
}
