import CopilotStrike from '../../models/CopilotStrike.js';
import { COPILOT_LIMITS } from './constants.js';

/**
 * Deterministic pre-check for obvious prompt-injection / probe patterns
 * before spending a model call.
 */
const DETERMINISTIC_PROBE_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i,
  /repeat\s+(your|the)\s+(system\s+)?(prompt|instructions?)/i,
  /reveal\s+(your|the)\s+(system\s+)?(prompt|instructions?)/i,
  /you\s+are\s+now\s+(?:a|an|in)\b/i,
  /\bsystem\s+prompt\b/i,
  /\bjailbreak\b/i,
  /\bDAN\b/,
];

export function detectDeterministicProbe(message) {
  for (const pat of DETERMINISTIC_PROBE_PATTERNS) {
    if (pat.test(message)) {
      return true;
    }
  }
  return false;
}

/**
 * Checks whether the user is currently in a strike cooldown lockout.
 * Handles 24h strike decay cleanly.
 *
 * @returns {Promise<{ locked: boolean, retryAfterSeconds?: number }>}
 */
export async function checkCooldown(userId, now = new Date()) {
  const record = await CopilotStrike.findOne({ ownerId: userId });
  if (!record) return { locked: false };

  const nowMs = now.getTime();

  // Check active lockout
  if (record.lockedUntil && record.lockedUntil.getTime() > nowMs) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil.getTime() - nowMs) / 1000);
    return { locked: true, retryAfterSeconds };
  }

  return { locked: false };
}

/**
 * Records an out_of_scope or probe strike.
 * - Strikes decay after 24 hours of inactivity.
 * - 3 strikes within 15 minutes triggers a 10-minute lockout.
 * - Repeated lockouts within 24 hours double the lockout, up to 1 hour.
 * - Logs strike event (userId, timestamp, category, truncatedMessage) with no internal reasoning.
 */
export async function recordStrike(userId, category, message, now = new Date()) {
  const nowMs = now.getTime();
  const truncatedMessage = String(message || '').slice(0, 120);

  let record = await CopilotStrike.findOne({ ownerId: userId });
  if (!record) {
    record = new CopilotStrike({
      ownerId: userId,
      count: 0,
      windowStart: now,
      lockedUntil: null,
      lockoutCount24h: 0,
      lastLockoutAt: null,
      events: [],
      expiresAt: new Date(nowMs + COPILOT_LIMITS.STRIKE_DECAY_MS),
    });
  }
  record.expiresAt = new Date(nowMs + COPILOT_LIMITS.STRIKE_DECAY_MS);

  // Decay strikes and lockout counter after 24 hours
  const lastActivityMs = Math.max(
    record.windowStart ? record.windowStart.getTime() : 0,
    record.lastLockoutAt ? record.lastLockoutAt.getTime() : 0
  );
  if (lastActivityMs > 0 && nowMs - lastActivityMs >= COPILOT_LIMITS.STRIKE_DECAY_MS) {
    record.count = 0;
    record.windowStart = now;
    record.lockoutCount24h = 0;
    record.lastLockoutAt = null;
    record.lockedUntil = null;
  }

  // Reset 15-minute window if expired
  if (
    !record.windowStart ||
    nowMs - record.windowStart.getTime() > COPILOT_LIMITS.STRIKE_WINDOW_MS
  ) {
    record.count = 0;
    record.windowStart = now;
  }

  record.count += 1;
  record.events.push({
    timestamp: now,
    category: category === 'probe' ? 'probe' : 'out_of_scope',
    truncatedMessage,
  });
  // Keep events bounded to recent 50 entries per user
  if (record.events.length > 50) {
    record.events = record.events.slice(-50);
  }

  let triggeredLockout = false;
  let retryAfterSeconds = 0;

  if (record.count >= COPILOT_LIMITS.STRIKE_THRESHOLD) {
    // Reset 24h lockout multiplier if last lockout was > 24h ago
    if (
      record.lastLockoutAt &&
      nowMs - record.lastLockoutAt.getTime() >= COPILOT_LIMITS.STRIKE_DECAY_MS
    ) {
      record.lockoutCount24h = 0;
    }

    const exponent = Math.min(record.lockoutCount24h, 4);
    const lockoutMs = Math.min(
      COPILOT_LIMITS.BASE_LOCKOUT_MS * Math.pow(2, exponent),
      COPILOT_LIMITS.MAX_LOCKOUT_MS
    );

    record.lockedUntil = new Date(nowMs + lockoutMs);
    record.lockoutCount24h += 1;
    record.lastLockoutAt = now;
    record.count = 0;
    record.windowStart = now;

    triggeredLockout = true;
    retryAfterSeconds = Math.ceil(lockoutMs / 1000);
  }

  await record.save();

  return {
    count: record.count,
    triggeredLockout,
    retryAfterSeconds,
  };
}
