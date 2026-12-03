export const USERNAME_MIN_LEN = 3;
export const USERNAME_MAX_LEN = 20;
export const USERNAME_CHANGE_COOLDOWN_DAYS = 30;

export const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'support',
  'help',
  'copilot',
  'campus',
  'campusconnect',
  'me',
  'edit',
  'search',
  'settings',
  'notifications',
  'messages',
  'skills',
  'sessions',
  'hackathon',
  'profile',
  'about',
  'login',
  'register',
  'api',
  'root',
  'system',
  'moderator',
  'staff',
  'faculty',
  'student',
  'u',
  'home',
  'find-teammates',
]);

/**
 * Validates a Campus Connect ID (username) against all format and reserved-word rules.
 * @param {string} raw
 * @returns {{ valid: boolean, normalized: string, code?: string, message?: string }}
 */
export function validateUsername(raw) {
  const normalized = String(raw ?? '').trim().toLowerCase();

  if (!normalized) {
    return {
      valid: false,
      normalized,
      code: 'USERNAME_REQUIRED',
      message: 'Campus Connect ID is required.',
    };
  }

  if (normalized.length < USERNAME_MIN_LEN || normalized.length > USERNAME_MAX_LEN) {
    return {
      valid: false,
      normalized,
      code: 'USERNAME_INVALID_LENGTH',
      message: `Campus Connect ID must be ${USERNAME_MIN_LEN} to ${USERNAME_MAX_LEN} characters.`,
    };
  }

  if (!/^[a-z0-9._]+$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      code: 'USERNAME_INVALID_CHARS',
      message: 'Use only lowercase letters, numbers, underscores, and periods.',
    };
  }

  if (normalized.startsWith('.') || normalized.endsWith('.')) {
    return {
      valid: false,
      normalized,
      code: 'USERNAME_EDGE_PERIOD',
      message: 'Campus Connect ID cannot start or end with a period.',
    };
  }

  if (normalized.includes('..')) {
    return {
      valid: false,
      normalized,
      code: 'USERNAME_CONSECUTIVE_PERIODS',
      message: 'Campus Connect ID cannot contain consecutive periods.',
    };
  }

  if (/^\d+$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      code: 'USERNAME_ALL_DIGITS',
      message: 'Campus Connect ID cannot be all numbers.',
    };
  }

  if (RESERVED_USERNAMES.has(normalized)) {
    return {
      valid: false,
      normalized,
      code: 'USERNAME_RESERVED',
      message: 'That Campus Connect ID is reserved.',
    };
  }

  return { valid: true, normalized };
}

/**
 * Builds candidate Campus Connect IDs from a user's name or requested base.
 */
export function buildUsernameCandidates(seedText = '', count = 8) {
  const base = String(seedText || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 14);
  const safeBase = base.length >= 3 && !/^\d+$/.test(base) ? base : 'campus_user';

  const suffixes = ['01', '07', '24', '26', '99', '101', '2026', '_cc'];
  const candidates = [];
  for (const sfx of suffixes) {
    const candidate = `${safeBase.slice(0, USERNAME_MAX_LEN - sfx.length)}${sfx}`;
    const check = validateUsername(candidate);
    if (check.valid && !candidates.includes(check.normalized)) {
      candidates.push(check.normalized);
    }
    if (candidates.length >= count) break;
  }
  return candidates;
}
