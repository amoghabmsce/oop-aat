import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import CopilotUsage from '../models/CopilotUsage.js';
import { getTodayInCampusTz } from '../config/campus.js';

const inFlightUsers = new Set();

function getNextMidnightCampusTzIso() {
  // Compute approximate reset timestamp (next UTC day boundary / 24h window)
  const now = new Date();
  const next = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  next.setUTCHours(0, 0, 0, 0);
  return next.toISOString();
}

/**
 * Per-minute rate limiter for Copilot chat.
 */
export const copilotPerMinuteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: () => Math.max(1, Number(process.env.COPILOT_RATE_PER_MIN || 10)),
  keyGenerator: (req) => (req.user?.id ? String(req.user.id) : ipKeyGenerator(req.ip)),
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    const resetAt = new Date(Date.now() + 60 * 1000).toISOString();
    res.status(429).json({
      success: false,
      error: {
        code: 'COPILOT_RATE_LIMIT',
        message: 'Too many Copilot requests. Please wait a moment and try again.',
        resetAt,
      },
    });
  },
});

/**
 * Checks and increments per-user daily model quota in MongoDB.
 * Called only when a request proceeds to the Gemini model (never for fast-path hits).
 * @returns {Promise<{ allowed: boolean, resetAt?: string }>}
 */
export async function checkAndIncrementDailyQuota(userId) {
  const dailyLimit = Math.max(1, Number(process.env.COPILOT_DAILY_LIMIT || 40));
  const now = new Date();
  const day = getTodayInCampusTz(now);
  const resetAt = getNextMidnightCampusTzIso();

  const usage = await CopilotUsage.findOne({ ownerId: userId, day });
  if (usage && usage.chatCount >= dailyLimit) {
    return { allowed: false, resetAt };
  }

  const expiresAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  await CopilotUsage.findOneAndUpdate(
    { ownerId: userId, day },
    { $inc: { chatCount: 1 }, $setOnInsert: { expiresAt } },
    { upsert: true, new: true }
  );

  return { allowed: true };
}

/**
 * Middleware wrapper for backward compatibility.
 */
export async function copilotDailyQuota(req, res, next) {
  try {
    const result = await checkAndIncrementDailyQuota(req.user?.id);
    if (!result.allowed) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'COPILOT_RATE_LIMIT',
          message: 'Daily Copilot limit reached. Please try again tomorrow.',
          resetAt: result.resetAt,
        },
      });
    }
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Enforces a global per-user concurrency of 1 in-flight Copilot chat request.
 */
export function copilotConcurrencyGuard(req, res, next) {
  const userId = String(req.user?.id || '');
  if (!userId) return next();

  if (inFlightUsers.has(userId)) {
    return res.status(429).json({
      success: false,
      error: {
        code: 'COPILOT_CONCURRENT_REQUEST',
        message:
          'A Copilot request is already in progress. Please wait for it to finish.',
      },
    });
  }

  inFlightUsers.add(userId);
  let released = false;
  const release = () => {
    if (!released) {
      released = true;
      inFlightUsers.delete(userId);
    }
  };

  res.on('finish', release);
  res.on('close', release);
  next();
}
