import {
  COPILOT_LIMITS,
  COPILOT_REFUSAL_TEXT,
  VALID_KINDS,
  VALID_RESPONSE_TYPES,
} from './constants.js';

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

export function checkTextAgainstGuard(text) {
  if (typeof text !== 'string') {
    return { ok: false, reason: 'non_string' };
  }

  for (const pattern of OUTPUT_DENY_PATTERNS) {
    if (pattern.test(text)) {
      return { ok: false, reason: 'denylist_match' };
    }
  }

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

export function shortenAtSentenceBoundary(str, maxLen) {
  if (typeof str !== 'string') return '';
  if (!maxLen || str.length <= maxLen) return str;

  const slice = str.slice(0, maxLen);
  let lastSentenceEnd = -1;
  for (let i = 0; i < slice.length; i++) {
    const ch = slice[i];
    if (ch === '.' || ch === '!' || ch === '?') {
      const next = slice[i + 1];
      if (!next || /\s/.test(next)) {
        lastSentenceEnd = i;
      }
    }
  }

  if (lastSentenceEnd >= Math.floor(maxLen * 0.4)) {
    return slice.slice(0, lastSentenceEnd + 1).trim();
  }

  const lastSpace = slice.lastIndexOf(' ');
  const wordEnd = lastSpace > 0 ? lastSpace : maxLen - 1;
  const trimmed = slice.slice(0, wordEnd).replace(/[.,;:!?-]+$/, '').trim();
  return trimmed ? `${trimmed}.` : '';
}

export function cleanPlainText(str, maxLen) {
  if (typeof str !== 'string') return '';
  const stripped = str
    .replace(/<[^>]*>/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\x00-\x09\x0B-\x1F\x7F]/g, ' ')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return maxLen && stripped.length > maxLen
    ? shortenAtSentenceBoundary(stripped, maxLen)
    : stripped;
}

/**
 * Validates and sanitizes the structured model output against:
 * - Response shape: { type, answer (<=600), summary (alias for UI compat), items (<=5), refineChips (<=3), proposal? }
 * - Tool-returned IDs allowlist
 * - Output guard denylist across all text fields
 */
export function validateAndGuardChatOutput(
  rawOutput,
  allowedItemsMap,
  createdProposal = null
) {
  if (!rawOutput || typeof rawOutput !== 'object' || Array.isArray(rawOutput)) {
    return { ok: false };
  }

  const scope =
    rawOutput.scope === 'off_topic' || rawOutput.scope === 'abuse'
      ? rawOutput.scope
      : 'in_scope';

  if (scope === 'off_topic' || scope === 'abuse' || rawOutput.type === 'refusal') {
    return {
      ok: true,
      scope,
      data: {
        type: 'refusal',
        answer: COPILOT_REFUSAL_TEXT,
        summary: COPILOT_REFUSAL_TEXT,
        items: [],
        refineChips: [],
      },
    };
  }

  const rawAnswer = rawOutput.answer ?? rawOutput.summary;
  const answer = cleanPlainText(rawAnswer, COPILOT_LIMITS.ANSWER_MAX_LEN);
  if (!answer || !checkTextAgainstGuard(answer).ok) {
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
    if (seen.has(key) || !allowedItemsMap || !allowedItemsMap.has(key)) {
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
    if (!cleaned || !checkTextAgainstGuard(cleaned).ok) {
      if (cleaned) return { ok: false };
      continue;
    }
    if (!refineChips.includes(cleaned)) refineChips.push(cleaned);
    if (refineChips.length >= COPILOT_LIMITS.MAX_REFINE_CHIPS) break;
  }

  let type = VALID_RESPONSE_TYPES.includes(rawOutput.type) ? rawOutput.type : null;
  if (createdProposal) {
    type = 'profile_proposal';
  } else if (!type || type === 'profile_proposal') {
    type = items.length > 0 ? 'results' : 'answer';
  }

  return {
    ok: true,
    scope: 'in_scope',
    data: {
      type,
      answer,
      summary: answer.slice(0, COPILOT_LIMITS.SUMMARY_MAX_LEN),
      items,
      refineChips,
      ...(createdProposal && { proposal: createdProposal }),
    },
  };
}
