import mongoose from 'mongoose';
import User from '../../models/User.js';
import SkillPost from '../../models/SkillPost.js';
import SkillRequest from '../../models/SkillRequest.js';
import TeamPost from '../../models/TeamPost.js';
import TeamMember from '../../models/TeamMember.js';
import CopilotSuggestionCache from '../../models/CopilotSuggestionCache.js';
import CopilotSuggestionDismissal from '../../models/CopilotSuggestionDismissal.js';
import CopilotUsage from '../../models/CopilotUsage.js';
import { getTodayInCampusTz } from '../../config/campus.js';
import { COPILOT_LIMITS } from './constants.js';
import { formatSkillPostCard, formatTeamPostCard, formatPersonCard, hydrateItems } from './tools.js';
import { writeSuggestionReasons } from './gemini.js';
import { checkTextAgainstGuard, cleanPlainText } from './guard.js';

function normalizeList(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.map((s) => String(s).trim().toLowerCase()).filter(Boolean);
}

export function buildUserContextSummary(user) {
  return {
    department: user.department || '',
    yearOfStudy: user.yearOfStudy || '',
    availabilityStatus: user.availabilityStatus || '',
    skillsITeach: Array.isArray(user.skillsITeach)
      ? user.skillsITeach
      : Array.isArray(user.skillsToShare)
        ? user.skillsToShare
        : [],
    skillsIWantToLearn: Array.isArray(user.skillsIWantToLearn)
      ? user.skillsIWantToLearn
      : Array.isArray(user.skillsToLearn)
        ? user.skillsToLearn
        : [],
    interests: Array.isArray(user.interests) ? user.interests : [],
  };
}

function buildTemplateReason(matchedSkills, kind, deptMatch) {
  if (matchedSkills.length > 0) {
    return `Matches your ${matchedSkills[0]} skill`;
  }
  if (deptMatch) {
    return 'From your department';
  }
  if (kind === 'team_post') return 'Open team looking for collaborators';
  if (kind === 'skill_post') return 'Active skill share on campus';
  return 'Active collaborator on Campus Connect';
}

/**
 * Invalidates a user's cached Copilot suggestions.
 */
export async function invalidateSuggestionsCache(userId) {
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) return;
  await CopilotSuggestionCache.deleteOne({ ownerId: userId });
}

/**
 * Computes and ranks suggestions deterministically from existing records only.
 */
export async function computeSuggestionsForUser(userId, { useModelReasons = true } = {}) {
  const user = await User.findById(userId).lean();
  if (!user) return [];

  const userSkills = new Set([
    ...normalizeList(user.skillsITeach),
    ...normalizeList(user.skillsIWantToLearn),
    ...normalizeList(user.skillsToShare),
    ...normalizeList(user.skillsToLearn),
    ...normalizeList(user.interests),
  ]);

  const [
    dismissals,
    mySkillRequests,
    myTeamMemberships,
    openSkills,
    openTeams,
    activePeople,
  ] = await Promise.all([
    CopilotSuggestionDismissal.find({ ownerId: userId }).lean(),
    SkillRequest.find({ fromId: userId }).select('postId').lean(),
    TeamMember.find({ user_id: userId }).select('post_id').lean(),
    SkillPost.find({ status: 'open', authorId: { $ne: userId } })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('authorId', 'name department yearOfStudy avatarUrl avatar')
      .lean(),
    TeamPost.find({ status: 'open', host_id: { $ne: userId } })
      .sort({ created_at: -1 })
      .limit(50)
      .populate('host_id', 'name department yearOfStudy avatarUrl avatar')
      .lean(),
    User.find({ _id: { $ne: userId }, status: 'active' })
      .select(
        'name headline department yearOfStudy availabilityStatus skillsITeach skillsIWantToLearn skillsToShare skillsToLearn interests avatarUrl avatar'
      )
      .limit(40)
      .lean(),
  ]);

  const dismissedSet = new Set(
    dismissals.map((d) => `${d.itemKind || d.kind}:${d.itemId || d.targetId}`)
  );
  const appliedSkillIds = new Set(
    mySkillRequests.map((r) => (r.postId ? String(r.postId) : '')).filter(Boolean)
  );
  const appliedTeamIds = new Set(
    myTeamMemberships.map((m) => (m.post_id ? String(m.post_id) : '')).filter(Boolean)
  );

  const candidates = [];
  const nowMs = Date.now();

  // Score SkillPosts
  for (const post of openSkills) {
    const id = String(post._id);
    if (dismissedSet.has(`skill_post:${id}`) || appliedSkillIds.has(id)) continue;

    const tags = Array.isArray(post.tags) ? post.tags : [];
    const matched = tags.filter((t) => userSkills.has(String(t).trim().toLowerCase()));
    const deptMatch =
      Boolean(user.department) && post.authorId?.department === user.department;
    const ageDays = post.createdAt
      ? (nowMs - new Date(post.createdAt).getTime()) / (1000 * 60 * 60 * 24)
      : 30;
    const recencyScore = ageDays <= 1 ? 3 : ageDays <= 7 ? 2 : 1;
    const score = matched.length * 4 + (deptMatch ? 1 : 0) + recencyScore;

    candidates.push({
      kind: 'skill_post',
      id,
      score,
      matched,
      deptMatch,
      card: formatSkillPostCard(post),
      reason: buildTemplateReason(matched, 'skill_post', deptMatch),
    });
  }

  // Score TeamPosts
  for (const team of openTeams) {
    const id = String(team._id);
    if (dismissedSet.has(`team_post:${id}`) || appliedTeamIds.has(id)) continue;

    const skills = Array.isArray(team.skills) ? team.skills : [];
    const matched = skills.filter((s) => userSkills.has(String(s).trim().toLowerCase()));
    const deptMatch =
      Boolean(user.department) && team.host_id?.department === user.department;
    const ageDays = team.created_at
      ? (nowMs - new Date(team.created_at).getTime()) / (1000 * 60 * 60 * 24)
      : 30;
    const recencyScore = ageDays <= 1 ? 3 : ageDays <= 7 ? 2 : 1;
    const score = matched.length * 3 + (deptMatch ? 1 : 0) + recencyScore;

    candidates.push({
      kind: 'team_post',
      id,
      score,
      matched,
      deptMatch,
      card: formatTeamPostCard(team),
      reason: buildTemplateReason(matched, 'team_post', deptMatch),
    });
  }

  // Score People
  for (const person of activePeople) {
    const id = String(person._id);
    if (dismissedSet.has(`person:${id}`)) continue;

    const personSkills = [
      ...(person.skillsITeach || []),
      ...(person.skillsToShare || []),
      ...(person.interests || []),
    ];
    const matched = personSkills.filter((s) =>
      userSkills.has(String(s).trim().toLowerCase())
    );
    const deptMatch = Boolean(user.department) && person.department === user.department;
    const score = matched.length * 3 + (deptMatch ? 1 : 0);

    candidates.push({
      kind: 'person',
      id,
      score,
      matched,
      deptMatch,
      card: formatPersonCard(person),
      reason: buildTemplateReason(matched, 'person', deptMatch),
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  const top = candidates.slice(0, COPILOT_LIMITS.MAX_ITEMS);

  // Optionally ask Gemini to write short reasons, falling back to template reasons
  if (useModelReasons && top.length > 0) {
    try {
      const aiReasons = await writeSuggestionReasons({
        userContext: buildUserContextSummary(user),
        candidates: top,
      });
      if (aiReasons) {
        for (const item of top) {
          const rawReason = aiReasons[item.id];
          if (typeof rawReason === 'string') {
            const cleaned = cleanPlainText(rawReason, COPILOT_LIMITS.REASON_MAX_LEN);
            if (cleaned && checkTextAgainstGuard(cleaned).ok) {
              item.reason = cleaned;
            }
          }
        }
      }
    } catch {
      // Keep template fallback reasons silently
    }
  }

  return top.map(({ kind, id, reason, card }) => ({
    kind,
    id,
    reason,
    card,
  }));
}

/**
 * Returns cached or freshly computed suggestions for GET /api/copilot/suggestions.
 */
export async function getSuggestions(userId, { refresh = false } = {}) {
  const now = new Date();

  if (refresh) {
    const day = getTodayInCampusTz(now);
    const usage = await CopilotUsage.findOne({ ownerId: userId, day });
    if (usage && usage.refreshCount >= COPILOT_LIMITS.SUGGESTION_REFRESH_DAILY_LIMIT) {
      const err = new Error('Daily suggestion refresh limit reached.');
      err.statusCode = 429;
      err.code = 'COPILOT_RATE_LIMIT';
      throw err;
    }

    const expiresAt = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    await CopilotUsage.findOneAndUpdate(
      { ownerId: userId, day },
      { $inc: { refreshCount: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, new: true }
    );
  } else {
    const cached = await CopilotSuggestionCache.findOne({
      ownerId: userId,
      expiresAt: { $gt: now },
    }).lean();
    if (cached && Array.isArray(cached.items)) {
      const hydrated = await hydrateItems(cached.items);
      return { items: hydrated, cached: true };
    }
  }

  const items = await computeSuggestionsForUser(userId);
  const cacheExpiresAt = new Date(now.getTime() + COPILOT_LIMITS.SUGGESTION_CACHE_TTL_MS);
  const compactRefs = items
    .filter((item) => mongoose.Types.ObjectId.isValid(item.id))
    .map(({ kind, id, reason }) => ({
      kind,
      id: new mongoose.Types.ObjectId(id),
      reason: reason || '',
    }));

  await CopilotSuggestionCache.findOneAndUpdate(
    { ownerId: userId },
    { items: compactRefs, expiresAt: cacheExpiresAt },
    { upsert: true, new: true }
  );

  return { items, cached: false };
}

/**
 * Dismisses a suggestion item so it no longer appears for the user.
 */
export async function dismissSuggestion(userId, itemKind, itemId) {
  await CopilotSuggestionDismissal.findOneAndUpdate(
    { ownerId: userId, itemKind, itemId },
    { $setOnInsert: { createdAt: new Date() } },
    { upsert: true, new: true }
  );
  await invalidateSuggestionsCache(userId);
}
