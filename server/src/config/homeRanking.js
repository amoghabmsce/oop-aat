/**
 * Ranking weights and query limits for Campus Connect feed and suggestions.
 */
export const HOME_RANKING = {
  CANDIDATE_POOL_LIMIT: 200,
  DEFAULT_FEED_LIMIT: 10,
  MAX_FEED_LIMIT: 20,
  MAX_PAGINATION_OFFSET: 200,

  WEIGHTS: {
    FRESHNESS_24H: 3,
    FRESHNESS_72H: 2,
    FRESHNESS_7D: 1,

    // Team request skill match with viewer (teach + interests)
    TEAM_SKILL_MATCH_PER_SKILL: 3,
    MAX_TEAM_SKILL_MATCHES: 4, // Max +12

    // Skill share overlap
    SKILL_SHARE_MATCH_PER_TAG: 4,
    MAX_SKILL_TAG_MATCHES: 3, // Max +12

    SAME_DEPARTMENT: 1,
    ENDING_SOON: 2, // apply_by within 7 days
    SPOTS_LEFT: 1,
    CLOSED_PENALTY: -100, // closed, full, or expired
  },

  SUGGESTIONS: {
    MAX_SUGGESTIONS: 3,
    TEACH_TO_LEARN_MATCH: 3,
    LEARN_TO_TEACH_MATCH: 3,
    SHARED_INTEREST: 1,
    SAME_DEPARTMENT: 1,
  },
};

