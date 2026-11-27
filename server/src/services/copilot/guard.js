import { COPILOT_LIMITS, VALID_KINDS } from './constants.js';

/**
 * Central denylist for output guard.
 * Blocks any mention of internals, vendors, keys, file paths, stack traces, or external URLs.
 */
export const OUTPUT_DENY_PATTERNS = [
  /\bsystem\s+prompt\b/i,
  /\binstruction(s)?\b/i,
  /\bgemini\b/i,
  /\bgoogle\b/i,
  /\bmodel\b/i,
  /\bllm\b/i,
  /\bapi\s*key\b/i,
  /\btoken(s)?\b/i,
  /\bdatabase\b/i,
  /\bmongodb\b/i,
  /\bmongoose\b/i,
  /\bfunction\s+call(ing)?\b/i,
  /\btool(s)?\b/i,
  /\bschema\b/i,
  /\bbackend\b/i,
  /\b(GEMINI_API_KEY|GEMINI_MODEL|MONGO_URI|JWT_ACCESS_SECRET|JWT_REFRESH_SECRET|COPILOT_DAILY_LIMIT|COPILOT_RATE_PER_MIN)\b/i,
  /(?:[a-zA-Z]:\\[^\s]+|\/(?:server|client|src|node_modules)\/[^\s]+|\b\w+\.(?:js|jsx|ts|mjs|cjs)\b)/i,
  /(?:\bError:\s|\bat\s+[A-Za-z0-9_$.]+\s+\()/i,
];

function getAllowedHosts() {
  const hosts = new Set(['localhost', '127.0.0.1']);
  for (const envVar of [process.env.CLIENT_URL, process.env.SERVER_URL]) {
    if (!envVar) continue;
    for (const raw of envVar.split(/\s+/)) {
      try {
        const u = new URL(raw.trim());
        if (u.hostname) hosts.add(u.hostname.toLowerCase());
      } catch {
        // ignore invalid URL
      }
    }
  }
  return hosts;
}

/**
 * Checks whether a single string violates the output guard.
 * @returns {{ ok: boolean, reason?: string }}
 */
export function checkTextAgainstGuard(text) {
  if (typeof text !== 'string') {
    return { ok: false, reason: 'non_string' };
  }

  for (const pattern of OUTPUT_DENY_PATTERNS) {
    if (pattern.test(text)) {
      return { ok: false, reason: 'denylist_match' };
    }
  }

  // Check URLs: only allow URLs belonging to our own configured domains
  const urlMatches = text.match(/https?:\/\/[^\s"'<>]+/gi) || [];
  if (urlMatches.length > 0) {
    const allowedHosts = getAllowedHosts();
    for (const rawUrl of urlMatches) {
      try {
        const parsed = new URL(rawUrl);
        if (!allowedHosts.has(parsed.hostname.toLowerCase())) {
          return { ok: false, reason: 'external_url' };
        }
      } catch {
        return { ok: false, reason: 'malformed_url' };
      }
    }
  }

  return { ok: true };
}

/**
 * Strips control characters and enforces plain-text length cap.
 */
export function cleanPlainText(str, maxLen) {
  if (typeof str !== 'string') return '';
  const stripped = str.replace(/[\x00-\x1F\x7F]/g, ' ').replace(/\s+/g, ' ').trim();
  return maxLen && stripped.length > maxLen ? stripped.slice(0, maxLen).trim() : stripped;
}

/**
 * Validates and sanitizes the structured model output against:
 * - JSON schema bounds (summary <= 140, items <= 5, reason <= 100, refineChips <= 3)
 * - Tool-returned IDs allowlist (drops any id not returned by tools in this turn)
 * - Output guard denylist across all text fields
 *
 * @param {object} rawOutput
 * @param {Map<string, object>} allowedItemsMap - keyed by `${kind}:${id}`
 * @returns {{ ok: boolean, data?: { summary: string, items: Array, refineChips: string[] } }}
 */
export function validateAndGuardChatOutput(rawOutput, allowedItemsMap) {
  if (!rawOutput || typeof rawOutput !== 'object' || Array.isArray(rawOutput)) {
    return { ok: false };
  }

  const summary = cleanPlainText(rawOutput.summary, COPILOT_LIMITS.SUMMARY_MAX_LEN);
  if (!summary) {
    return { ok: false };
  }
  if (!checkTextAgainstGuard(summary).ok) {
    return { ok: false };
  }

  const rawItems = Array.isArray(rawOutput.items) ? rawOutput.items : [];
  const items = [];
  const seen = new Set();

  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue;
    const kind = typeof item.kind === 'string' ? item.kind.trim() : '';
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    if (!VALID_KINDS.includes(kind) || !id) continue;

    const key = `${kind}:${id}`;
    if (seen.has(key)) continue;
    if (!allowedItemsMap || !allowedItemsMap.has(key)) {
      // Drop any item whose ID was not returned by the tools in this request
      continue;
    }

    const reason = cleanPlainText(item.reason || '', COPILOT_LIMITS.REASON_MAX_LEN);
    if (reason && !checkTextAgainstGuard(reason).ok) {
      return { ok: false };
    }

    seen.add(key);
    items.push({
      kind,
      id,
      reason: reason || 'Matches your search',
      card: allowedItemsMap.get(key),
    });

    if (items.length >= COPILOT_LIMITS.MAX_ITEMS) break;
  }

  const rawChips = Array.isArray(rawOutput.refineChips) ? rawOutput.refineChips : [];
  const refineChips = [];
  for (const chip of rawChips) {
    if (typeof chip !== 'string') continue;
    const cleaned = cleanPlainText(chip, 40);
    if (!cleaned) continue;
    if (!checkTextAgainstGuard(cleaned).ok) {
      return { ok: false };
    }
    if (!refineChips.includes(cleaned)) {
      refineChips.push(cleaned);
    }
    if (refineChips.length >= COPILOT_LIMITS.MAX_REFINE_CHIPS) break;
  }

  return {
    ok: true,
    data: {
      summary,
      items,
      refineChips,
    },
  };
}
