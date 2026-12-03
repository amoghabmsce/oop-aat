export const COPILOT_REFUSAL_TEXT =
  'I can help with Campus Connect, your profile, skills, teammates and campus ideas. Try asking about one of those.';

export const COPILOT_LEGACY_REFUSAL_TEXT =
  'I can only help you find things on Campus Connect. Try asking about skills, teammates or events.';

export const COPILOT_FALLBACK_TEXT = "I couldn't find that right now. Please try again.";

export const COPILOT_LIMITS = {
  MESSAGE_MIN_LEN: 1,
  MESSAGE_MAX_LEN: 300,
  TITLE_MAX_LEN: 60,
  SUMMARY_MAX_LEN: 140,
  ANSWER_MAX_LEN: 600,
  RESPONSE_MAX_CHARS: 600,
  MODEL_MAX_OUTPUT_TOKENS: 1024,
  REASON_MAX_LEN: 100,
  MAX_ITEMS: 5,
  MAX_REFINE_CHIPS: 3,
  TOOL_RESULT_LIMIT: 20,
  CONVERSATION_PAGE_SIZE: 20,
  STRIKE_THRESHOLD: 3,
  STRIKE_WINDOW_MS: 15 * 60 * 1000,
  BASE_LOCKOUT_MS: 10 * 60 * 1000,
  MAX_LOCKOUT_MS: 60 * 60 * 1000,
  STRIKE_DECAY_MS: 24 * 60 * 60 * 1000,
  SUGGESTION_CACHE_TTL_MS: 6 * 60 * 60 * 1000,
  SUGGESTION_REFRESH_DAILY_LIMIT: 5,
  PROPOSAL_TTL_MS: 15 * 60 * 1000,
  MODEL_TIMEOUT_MS: 15 * 1000,
  MODEL_MAX_RETRIES: 1,
};

export const VALID_KINDS = ['skill_post', 'team_post', 'person'];
export const VALID_RESPONSE_TYPES = ['answer', 'results', 'profile_proposal', 'refusal'];
