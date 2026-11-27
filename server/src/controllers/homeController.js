import mongoose from 'mongoose';
import TeamPost from '../models/TeamPost.js';
import SkillPost from '../models/SkillPost.js';
import TeamMember from '../models/TeamMember.js';
import SkillRequest from '../models/SkillRequest.js';
import SkillSession from '../models/SkillSession.js';
import User from '../models/User.js';
import SuggestionDismissal from '../models/SuggestionDismissal.js';
import Notification from '../models/Notification.js';
import { generateLazySessionReminders, formatNotificationItem } from '../utils/notifications.js';
import { DEPARTMENTS } from '../../../shared/constants/departments.js';
import { CAMPUS_TZ } from '../../../shared/constants/timezone.js';
import { HOME_RANKING } from '../config/homeRanking.js';
import { REASON_TEMPLATES } from '../constants/homeTemplates.js';
import { sanitizePlainText } from '../utils/profileValidation.js';
import { countUserNonHostTeams } from './teammateController.js';

const ALLOWED_FEED_PARAMS = new Set([
  'type',
  'department',
  'openOnly',
  'endingSoon',
  'sort',
  'limit',
  'cursor',
]);

const ALLOWED_STATUS_PARAMS = new Set([
  'since',
  'type',
  'department',
  'openOnly',
  'endingSoon',
]);

export function toISOUTC(dateInput) {
  if (!dateInput) return new Date().toISOString();
  const d = new Date(dateInput);
  return Number.isFinite(d.getTime()) ? d.toISOString() : new Date().toISOString();
}

export function getTodayCampusTZ(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: CAMPUS_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function getDaysDifference(dateStr, baseDateStr) {
  const d1 = new Date(dateStr);
  const d2 = new Date(baseDateStr);
  if (!Number.isFinite(d1.getTime()) || !Number.isFinite(d2.getTime())) return null;
  const diffMs = d1.getTime() - d2.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

function normalizeTag(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeTags(arr) {
  if (!Array.isArray(arr)) return [];
  const set = new Set();
  const result = [];
  for (const item of arr) {
    const norm = normalizeTag(item);
    if (norm && !set.has(norm)) {
      set.add(norm);
      result.push(norm);
    }
  }
  return result;
}

export function sanitizePerson(user) {
  if (!user) return null;
  const id = String(user._id || user.id || '');
  return {
    id,
    name: sanitizePlainText(user.name || 'Campus Member'),
    department: sanitizePlainText(user.department || ''),
    year: user.yearOfStudy || '',
    avatar: user.avatarUrl || user.avatar || '',
  };
}

/**
 * GET /api/feed
 */
export async function getFeed(req, res, next) {
  try {
    const queryKeys = Object.keys(req.query);
    for (const key of queryKeys) {
      if (!ALLOWED_FEED_PARAMS.has(key)) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_QUERY', message: `Unknown parameter '${key}'.` },
        });
      }
    }

    const type = req.query.type || 'all';
    if (!['all', 'team_request', 'skill_share'].includes(type)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_TYPE', message: 'Type must be all, team_request, or skill_share.' },
      });
    }

    let department = req.query.department;
    if (department) {
      const match = DEPARTMENTS.find((d) => d.toLowerCase() === department.toLowerCase());
      if (!match) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_DEPARTMENT', message: 'Department must be a valid campus department.' },
        });
      }
      department = match;
    }

    const openOnly = req.query.openOnly === undefined ? true : req.query.openOnly === 'true';
    if (req.query.openOnly !== undefined && req.query.openOnly !== 'true' && req.query.openOnly !== 'false') {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_OPEN_ONLY', message: 'openOnly must be true or false.' },
      });
    }

    const endingSoon = req.query.endingSoon === 'true';
    if (req.query.endingSoon !== undefined && req.query.endingSoon !== 'true' && req.query.endingSoon !== 'false') {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_ENDING_SOON', message: 'endingSoon must be true or false.' },
      });
    }

    const sort = req.query.sort || 'recommended';
    if (!['recommended', 'latest'].includes(sort)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_SORT', message: 'Sort must be recommended or latest.' },
      });
    }

    let limit = HOME_RANKING.DEFAULT_FEED_LIMIT;
    if (req.query.limit !== undefined) {
      const parsedLimit = Number(req.query.limit);
      if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > HOME_RANKING.MAX_FEED_LIMIT) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_LIMIT', message: 'Limit must be an integer between 1 and 20.' },
        });
      }
      limit = parsedLimit;
    }

    // Decode cursor if provided
    let cursorData = null;
    if (req.query.cursor) {
      try {
        const decodedStr = Buffer.from(req.query.cursor, 'base64url').toString('utf8');
        cursorData = JSON.parse(decodedStr);
        if (
          !cursorData ||
          typeof cursorData !== 'object' ||
          !cursorData.asOf ||
          !Number.isFinite(new Date(cursorData.asOf).getTime()) ||
          typeof cursorData.offset !== 'number' ||
          cursorData.offset < 0
        ) {
          throw new Error();
        }
      } catch {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_CURSOR', message: 'Cursor is invalid.' },
        });
      }
    }

    const asOf = cursorData ? cursorData.asOf : toISOUTC(new Date());
    const offset = cursorData ? cursorData.offset : 0;
    const asOfDate = new Date(asOf);
    const todayTZ = getTodayCampusTZ(asOfDate);
    const sevenDaysDate = new Date(asOfDate.getTime() + 7 * 24 * 60 * 60 * 1000);
    const sevenDaysTZ = getTodayCampusTZ(sevenDaysDate);

    // If MongoDB is not connected (e.g. in standalone test process), return empty safe response
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        data: {
          items: [],
          nextCursor: null,
          asOf,
          viewer: {
            teamCount: 0,
            skillPendingCount: 0,
            teamLimitReached: false,
            skillLimitReached: false,
          },
        },
      });
    }

    // Current viewer details
    const viewerId = req.user.id;
    const viewer = await User.findById(viewerId).lean();
    const viewerTeachSkills = normalizeTags(viewer?.skillsITeach ?? viewer?.skillsToShare);
    const viewerLearnSkills = normalizeTags(viewer?.skillsIWantToLearn ?? viewer?.skillsToLearn);
    const viewerInterests = normalizeTags(viewer?.interests);
    const viewerTeamSkills = [...new Set([...viewerTeachSkills, ...viewerInterests])];
    const viewerDept = viewer?.department || '';

    // 1. Fetch Candidate Posts (up to 200 newest of each kind <= asOf)
    let candidateTeamPosts = [];
    if (type === 'all' || type === 'team_request') {
      const tpQuery = {
        created_at: { $lte: asOfDate },
        status: openOnly ? 'open' : { $in: ['open', 'closed'] },
      };
      candidateTeamPosts = await TeamPost.find(tpQuery)
        .sort({ created_at: -1, _id: -1 })
        .limit(HOME_RANKING.CANDIDATE_POOL_LIMIT)
        .populate('host_id')
        .lean();
    }

    let candidateSkillPosts = [];
    if (type === 'all' || type === 'skill_share') {
      // Skill posts have no apply_by deadline, so endingSoon excludes all skill posts
      if (!endingSoon) {
        const spQuery = {
          createdAt: { $lte: asOfDate },
          status: openOnly ? 'open' : { $in: ['open', 'closed'] },
        };
        candidateSkillPosts = await SkillPost.find(spQuery)
          .sort({ createdAt: -1, _id: -1 })
          .limit(HOME_RANKING.CANDIDATE_POOL_LIMIT)
          .populate('authorId')
          .lean();
      }
    }

    // 2. Filter candidates by active, verified authors and department
    candidateTeamPosts = candidateTeamPosts.filter((tp) => {
      const host = tp.host_id;
      if (!host || host.status !== 'active' || host.emailVerified === false) return false;
      if (department && host.department?.toLowerCase() !== department.toLowerCase()) return false;
      return true;
    });

    candidateSkillPosts = candidateSkillPosts.filter((sp) => {
      const author = sp.authorId;
      if (!author || author.status !== 'active' || author.emailVerified === false) return false;
      if (department && author.department?.toLowerCase() !== department.toLowerCase()) return false;
      return true;
    });

    // 3. Batch fetch TeamMember data for candidate team posts
    const tpIds = candidateTeamPosts.map((tp) => tp._id);
    const allMemberships = tpIds.length > 0
      ? await TeamMember.find({ post_id: { $in: tpIds } }).lean()
      : [];

    const memberCountMap = new Map(); // confirmed members (status === 'member')
    const viewerTeamStatusMap = new Map(); // viewer's membership status per post

    for (const m of allMemberships) {
      const pid = String(m.post_id);
      if (m.status === 'member') {
        memberCountMap.set(pid, (memberCountMap.get(pid) || 0) + 1);
      }
      if (String(m.user_id) === String(viewerId)) {
        viewerTeamStatusMap.set(pid, m.status);
      }
    }

    // 4. Batch fetch SkillRequest data for candidate skill posts
    const spIds = candidateSkillPosts.map((sp) => sp._id);
    const viewerSkillRequests = spIds.length > 0
      ? await SkillRequest.find({
          postId: { $in: spIds },
          fromId: viewerId,
        }).lean()
      : [];

    const viewerSkillStatusMap = new Map();
    for (const sr of viewerSkillRequests) {
      if (sr.postId) {
        viewerSkillStatusMap.set(String(sr.postId), sr.status);
      }
    }

    // 5. Evaluate and filter candidates
    const validCandidates = [];

    // Process Team Posts
    for (const tp of candidateTeamPosts) {
      const host = tp.host_id;
      const pid = String(tp._id);
      const admittedMembers = memberCountMap.get(pid) || 0;
      const totalMembers = admittedMembers + 1; // including host
      const isFull = totalMembers >= tp.team_size;
      const isExpired = Boolean(tp.apply_by && tp.apply_by < todayTZ);
      const isClosed = tp.status === 'closed';

      if (openOnly && (isClosed || isFull || isExpired)) {
        continue;
      }

      const isEndingSoon = Boolean(
        tp.status === 'open' &&
        tp.apply_by &&
        tp.apply_by >= todayTZ &&
        tp.apply_by <= sevenDaysTZ
      );

      if (endingSoon && !isEndingSoon) {
        continue;
      }

      // Determine viewerState
      let viewerState = 'none';
      if (String(host._id) === String(viewerId)) {
        viewerState = 'host';
      } else {
        const membership = viewerTeamStatusMap.get(pid);
        if (membership === 'member') viewerState = 'member';
        else if (membership === 'pending') viewerState = 'pending';
        else if (membership === 'declined') viewerState = 'declined';
      }

      validCandidates.push({
        raw: tp,
        kind: 'team_request',
        id: pid,
        title: sanitizePlainText(tp.title || ''),
        description: sanitizePlainText(tp.description || ''),
        author: sanitizePerson(host),
        createdAt: toISOUTC(tp.created_at),
        eventName: sanitizePlainText(tp.event_name || ''),
        roles: Array.isArray(tp.roles)
          ? tp.roles.map((r) => (typeof r === 'string' ? { name: r, skills: [] } : r))
          : [],
        skills: Array.isArray(tp.skills) ? tp.skills : [],
        teamSize: tp.team_size,
        memberCount: totalMembers,
        applyBy: tp.apply_by || '',
        isFull,
        isExpired,
        isClosed,
        isEndingSoon,
        viewerState,
      });
    }

    // Process Skill Posts
    for (const sp of candidateSkillPosts) {
      const author = sp.authorId;
      const pid = String(sp._id);
      const isClosed = sp.status === 'closed';

      if (openOnly && isClosed) {
        continue;
      }

      let viewerState = 'none';
      if (String(author._id) === String(viewerId)) {
        viewerState = 'author';
      } else {
        const reqStatus = viewerSkillStatusMap.get(pid);
        if (reqStatus === 'confirmed') viewerState = 'confirmed';
        else if (reqStatus === 'pending') viewerState = 'pending';
        else if (reqStatus === 'declined') viewerState = 'declined';
      }

      validCandidates.push({
        raw: sp,
        kind: 'skill_share',
        id: pid,
        title: sanitizePlainText(sp.title || ''),
        description: sanitizePlainText(sp.description || ''),
        author: sanitizePerson(author),
        createdAt: toISOUTC(sp.createdAt),
        type: sp.type,
        category: sp.category,
        tags: Array.isArray(sp.tags) ? sp.tags : [],
        availability: sp.availability || '',
        status: sp.status,
        viewerState,
      });
    }

    // 6. Ranking and Scoring
    const scoredCandidates = validCandidates.map((item) => {
      let score = 0;
      let reason = null;

      const createdTime = new Date(item.createdAt).getTime();
      const ageHours = Math.max(0, (asOfDate.getTime() - createdTime) / (1000 * 60 * 60));

      // Freshness
      if (ageHours < 24) {
        score += HOME_RANKING.WEIGHTS.FRESHNESS_24H;
      } else if (ageHours < 72) {
        score += HOME_RANKING.WEIGHTS.FRESHNESS_72H;
      } else if (ageHours < 168) {
        score += HOME_RANKING.WEIGHTS.FRESHNESS_7D;
      }

      // Department
      const isSameDept =
        viewerDept &&
        item.author.department &&
        item.author.department.toLowerCase() === viewerDept.toLowerCase();

      if (isSameDept) {
        score += HOME_RANKING.WEIGHTS.SAME_DEPARTMENT;
      }

      let matchedSkillName = null;
      let matchedSkillList = [];
      let endingSoonDays = null;

      if (item.kind === 'team_request') {
        // Skill match with viewer's skills
        const postSkills = normalizeTags(item.skills);
        const matched = postSkills.filter((s) => viewerTeamSkills.includes(s));
        if (matched.length > 0) {
          const count = Math.min(matched.length, HOME_RANKING.WEIGHTS.MAX_TEAM_SKILL_MATCHES);
          score += count * HOME_RANKING.WEIGHTS.TEAM_SKILL_MATCH_PER_SKILL;
          matchedSkillList = matched;
        }

        // Urgency
        if (item.isEndingSoon) {
          score += HOME_RANKING.WEIGHTS.ENDING_SOON;
          endingSoonDays = getDaysDifference(item.applyBy, todayTZ);
        }

        // Availability (spots left)
        if (!item.isFull && !item.isClosed && !item.isExpired) {
          score += HOME_RANKING.WEIGHTS.SPOTS_LEFT;
        }

        // Closed penalty
        if (item.isClosed || item.isFull || item.isExpired) {
          score += HOME_RANKING.WEIGHTS.CLOSED_PENALTY;
        }
      } else if (item.kind === 'skill_share') {
        const postTags = normalizeTags(item.tags);
        if (item.type === 'teach') {
          const matched = postTags.filter((t) => viewerLearnSkills.includes(t));
          if (matched.length > 0) {
            const count = Math.min(matched.length, HOME_RANKING.WEIGHTS.MAX_SKILL_TAG_MATCHES);
            score += count * HOME_RANKING.WEIGHTS.SKILL_SHARE_MATCH_PER_TAG;
            matchedSkillName = matched[0];
          }
        } else if (item.type === 'learn') {
          const matched = postTags.filter((t) => viewerTeachSkills.includes(t));
          if (matched.length > 0) {
            const count = Math.min(matched.length, HOME_RANKING.WEIGHTS.MAX_SKILL_TAG_MATCHES);
            score += count * HOME_RANKING.WEIGHTS.SKILL_SHARE_MATCH_PER_TAG;
            matchedSkillName = matched[0];
          }
        }

        if (item.status === 'closed') {
          score += HOME_RANKING.WEIGHTS.CLOSED_PENALTY;
        }
      }

      // Reason selection by priority: Skill match > Ending soon > Same department
      if (sort === 'recommended') {
        if (item.kind === 'team_request' && matchedSkillList.length > 0) {
          reason = REASON_TEMPLATES.SKILL_MATCH(matchedSkillList);
        } else if (item.kind === 'skill_share' && matchedSkillName) {
          reason =
            item.type === 'teach'
              ? REASON_TEMPLATES.TEACH_MATCH(matchedSkillName)
              : REASON_TEMPLATES.LEARN_MATCH(matchedSkillName);
        } else if (item.kind === 'team_request' && endingSoonDays !== null) {
          reason = REASON_TEMPLATES.ENDING_SOON(endingSoonDays);
        } else if (isSameDept) {
          reason = REASON_TEMPLATES.SAME_DEPARTMENT;
        }
      }

      // Clean up internal helper fields before returning
      const { raw, isEndingSoon, ...cleanItem } = item;
      return {
        ...cleanItem,
        score,
        reason,
      };
    });

    // 7. Sort
    if (sort === 'recommended') {
      scoredCandidates.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        const timeDiff = new Date(b.createdAt) - new Date(a.createdAt);
        if (timeDiff !== 0) return timeDiff;
        return String(b.id).localeCompare(String(a.id));
      });
    } else {
      scoredCandidates.sort((a, b) => {
        const timeDiff = new Date(b.createdAt) - new Date(a.createdAt);
        if (timeDiff !== 0) return timeDiff;
        return String(b.id).localeCompare(String(a.id));
      });
    }

    // 8. Pagination slice
    const paginatedItems = scoredCandidates.slice(offset, offset + limit);
    const nextOffset = offset + paginatedItems.length;
    const hasMore = nextOffset < scoredCandidates.length && nextOffset < HOME_RANKING.MAX_PAGINATION_OFFSET;

    const nextCursor = hasMore
      ? Buffer.from(JSON.stringify({ asOf, offset: nextOffset })).toString('base64url')
      : null;

    // 9. Viewer summary block (computed once)
    const teamCount = await countUserNonHostTeams(viewerId);
    const skillPendingCount = await SkillRequest.countDocuments({
      toId: viewerId,
      status: 'pending',
    });
    const userOutgoingPendingSkillRequests = await SkillRequest.countDocuments({
      fromId: viewerId,
      status: 'pending',
    });

    const viewerSummary = {
      teamCount,
      skillPendingCount,
      teamLimitReached: teamCount >= 3,
      skillLimitReached: userOutgoingPendingSkillRequests >= 5,
    };

    return res.json({
      success: true,
      data: {
        items: paginatedItems.map(({ score, ...fields }) => fields),
        nextCursor,
        asOf,
        viewer: viewerSummary,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Common session fetcher for Home sessions (max 3) and /sessions/upcoming (max 20).
 */
async function fetchSessionsForUser(userId, limit = 3) {
  if (mongoose.connection.readyState !== 1) return [];

  const now = new Date();

  // Find all confirmed requests involving user
  const confirmedRequests = await SkillRequest.find({
    $or: [{ fromId: userId }, { toId: userId }],
    status: 'confirmed',
  })
    .populate('fromId', 'name department yearOfStudy avatarUrl avatar')
    .populate('toId', 'name department yearOfStudy avatarUrl avatar')
    .populate('postId', 'type')
    .lean();

  if (confirmedRequests.length === 0) return [];

  const requestMap = new Map();
  for (const r of confirmedRequests) {
    requestMap.set(String(r._id), r);
  }

  const reqIds = Array.from(requestMap.keys());
  const sessions = await SkillSession.find({
    requestId: { $in: reqIds },
    status: 'upcoming',
    startAt: { $gt: now },
  })
    .sort({ startAt: 1 })
    .limit(limit)
    .lean();

  return sessions.map((s) => {
    const r = requestMap.get(String(s.requestId));
    let partner = null;
    let viewerRole = null;

    if (r) {
      const isFrom = String(r.fromId?._id || r.fromId) === String(userId);
      partner = sanitizePerson(isFrom ? r.toId : r.fromId);

      const postType = r.postId?.type;
      if (postType === 'teach') {
        viewerRole = isFrom ? 'learning' : 'teaching';
      } else if (postType === 'learn') {
        viewerRole = isFrom ? 'teaching' : 'learning';
      }
    }

    return {
      id: String(s._id),
      title: sanitizePlainText(s.title || 'Skill Session'),
      startAt: toISOUTC(s.startAt),
      endAt: toISOUTC(s.endAt),
      place: sanitizePlainText(s.place || ''),
      with: partner,
      viewerRole,
      requestId: String(s.requestId),
    };
  });
}

/**
 * GET /api/home/sessions
 */
export async function getHomeSessions(req, res, next) {
  try {
    const sessions = await fetchSessionsForUser(req.user.id, 3);
    return res.json({
      success: true,
      data: { sessions },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/sessions/upcoming
 */
export async function getUpcomingSessions(req, res, next) {
  try {
    const sessions = await fetchSessionsForUser(req.user.id, 20);
    return res.json({
      success: true,
      data: { sessions },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/home/suggestions
 */
export async function getHomeSuggestions(req, res, next) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        data: { suggestions: [], emptyReason: 'no_matches' },
      });
    }

    const viewerId = req.user.id;
    const viewer = await User.findById(viewerId).lean();

    const viewerTeach = normalizeTags(viewer?.skillsITeach ?? viewer?.skillsToShare);
    const viewerLearn = normalizeTags(viewer?.skillsIWantToLearn ?? viewer?.skillsToLearn);
    const viewerInterests = normalizeTags(viewer?.interests);
    const viewerDept = viewer?.department || '';

    const hasAnySkills =
      viewerTeach.length > 0 || viewerLearn.length > 0 || viewerInterests.length > 0;

    if (!hasAnySkills) {
      return res.json({
        success: true,
        data: {
          suggestions: [],
          emptyReason: 'no_skills',
        },
      });
    }

    // Excluded users:
    // 1. Viewer self
    // 2. Dismissed users
    const dismissals = await SuggestionDismissal.find({ user_id: viewerId }).lean();
    const dismissedUserIds = new Set(dismissals.map((d) => String(d.dismissed_user_id)));
    dismissedUserIds.add(String(viewerId));

    // 3. Users with whom viewer already has confirmed skill connection
    const confirmedConnections = await SkillRequest.find({
      $or: [{ fromId: viewerId }, { toId: viewerId }],
      status: 'confirmed',
    }).lean();

    for (const c of confirmedConnections) {
      const otherId = String(c.fromId) === String(viewerId) ? String(c.toId) : String(c.fromId);
      dismissedUserIds.add(otherId);
    }

    // 4. Candidate users: active, verified
    const candidates = await User.find({
      _id: { $nin: Array.from(dismissedUserIds).map((id) => new mongoose.Types.ObjectId(id)) },
      status: 'active',
      emailVerified: true,
    })
      .limit(100)
      .lean();

    const scored = [];
    for (const other of candidates) {
      const otherTeach = normalizeTags(other.skillsITeach ?? other.skillsToShare);
      const otherLearn = normalizeTags(other.skillsIWantToLearn ?? other.skillsToLearn);
      const otherInterests = normalizeTags(other.interests);

      let score = 0;
      let reason = '';
      const matchedSkills = [];

      // Viewer teaches -> other wants to learn (+3)
      const teachMatches = viewerTeach.filter((s) => otherLearn.includes(s));
      if (teachMatches.length > 0) {
        score += teachMatches.length * HOME_RANKING.SUGGESTIONS.TEACH_TO_LEARN_MATCH;
        matchedSkills.push(...teachMatches);
        if (!reason) {
          reason = REASON_TEMPLATES.SUGGESTION_WANTS_YOU_TEACH(teachMatches[0]);
        }
      }

      // Other teaches -> viewer wants to learn (+3)
      const learnMatches = otherTeach.filter((s) => viewerLearn.includes(s));
      if (learnMatches.length > 0) {
        score += learnMatches.length * HOME_RANKING.SUGGESTIONS.LEARN_TO_TEACH_MATCH;
        matchedSkills.push(...learnMatches);
        if (!reason) {
          reason = REASON_TEMPLATES.SUGGESTION_TEACHES_YOU_WANT(learnMatches[0]);
        }
      }

      // Shared interests (+1)
      const interestMatches = viewerInterests.filter((s) => otherInterests.includes(s));
      if (interestMatches.length > 0) {
        score += interestMatches.length * HOME_RANKING.SUGGESTIONS.SHARED_INTEREST;
        matchedSkills.push(...interestMatches);
        if (!reason) {
          reason = REASON_TEMPLATES.SUGGESTION_SHARES_SKILLS(interestMatches);
        }
      }

      // Same department (+1)
      const isSameDept =
        viewerDept &&
        other.department &&
        other.department.toLowerCase() === viewerDept.toLowerCase();

      if (isSameDept) {
        score += HOME_RANKING.SUGGESTIONS.SAME_DEPARTMENT;
        if (!reason) {
          reason = REASON_TEMPLATES.SUGGESTION_SAME_DEPT;
        }
      }

      // Exclude score === 0
      if (score > 0) {
        const uniqueMatched = [...new Set(matchedSkills)].slice(0, 3);
        scored.push({
          user: sanitizePerson(other),
          matchedSkills: uniqueMatched,
          reason: reason || 'Suggested campus match',
          score,
          userId: String(other._id),
        });
      }
    }

    // Sort by score descending, tie break by user id
    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.userId.localeCompare(b.userId);
    });

    const suggestions = scored.slice(0, HOME_RANKING.SUGGESTIONS.MAX_SUGGESTIONS).map((s) => ({
      user: s.user,
      matchedSkills: s.matchedSkills,
      reason: s.reason,
    }));

    return res.json({
      success: true,
      data: {
        suggestions,
        emptyReason: suggestions.length === 0 ? 'no_matches' : null,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/home/suggestions/:userId/dismiss
 */
export async function dismissSuggestion(req, res, next) {
  try {
    const viewerId = req.user.id;
    const targetUserId = req.params.userId;

    if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User not found.' },
      });
    }

    if (String(viewerId) === String(targetUserId)) {
      return res.status(400).json({
        success: false,
        error: { code: 'DISMISS_SELF_FORBIDDEN', message: 'You cannot dismiss yourself.' },
      });
    }

    const targetUser = await User.findById(targetUserId).lean();
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User not found.' },
      });
    }

    // Idempotent upsert
    await SuggestionDismissal.updateOne(
      { user_id: viewerId, dismissed_user_id: targetUserId },
      { $setOnInsert: { created_at: new Date() } },
      { upsert: true }
    );

    return res.json({
      success: true,
      data: { dismissed: true },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/home/status?since=&type=&department=&openOnly=&endingSoon=
 */
export async function getHomeStatus(req, res, next) {
  try {
    const viewerId = req.user.id;

    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        data: {
          unreadCount: 0,
          notice: null,
          newPostsCount: 0,
        },
      });
    }

    // 1. Lazily generate upcoming session reminders
    await generateLazySessionReminders(viewerId);

    // 2. Unread notification count
    const unreadCount = await Notification.countDocuments({
      user_id: viewerId,
      read_at: null,
    });

    // 3. Notice resolution priority
    const unreadNotifications = await Notification.find({
      user_id: viewerId,
      read_at: null,
    })
      .sort({ created_at: -1 })
      .lean();

    let noticeItem = null;
    const now = new Date();
    const fortyEightHoursAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

    // Priority 1: session_reminder_1h
    noticeItem = unreadNotifications.find((n) => n.type === 'session_reminder_1h');

    // Priority 2: session_reminder_24h
    if (!noticeItem) {
      noticeItem = unreadNotifications.find((n) => n.type === 'session_reminder_24h');
    }

    // Priority 3: request_received or join_request_received in last 48 hours
    if (!noticeItem) {
      noticeItem = unreadNotifications.find((n) => {
        const isRequest =
          n.type === 'request_received' || n.type === 'join_request_received';
        if (!isRequest) return false;
        const created = new Date(n.created_at);
        return created >= fortyEightHoursAgo;
      });
    }

    let notice = null;
    if (noticeItem) {
      const formatted = formatNotificationItem(noticeItem);
      notice = {
        id: formatted.id,
        text: formatted.text,
        href: formatted.href,
        kind: noticeItem.type,
      };
    }

    // 4. newPostsCount computation
    let newPostsCount = 0;
    if (req.query.since) {
      const sinceDate = new Date(req.query.since);
      if (Number.isFinite(sinceDate.getTime())) {
        const type = req.query.type || 'all';
        const openOnly = req.query.openOnly !== 'false';
        const department = req.query.department;

        let teamFilter = {
          created_at: { $gt: sinceDate },
          host_id: { $ne: viewerId },
        };
        if (openOnly) teamFilter.status = 'open';

        let skillFilter = {
          createdAt: { $gt: sinceDate },
          authorId: { $ne: viewerId },
        };
        if (openOnly) skillFilter.status = 'open';

        let newTeams = 0;
        if (type === 'all' || type === 'team_request') {
          const tps = await TeamPost.find(teamFilter).populate('host_id').lean();
          const validTps = tps.filter((tp) => {
            const h = tp.host_id;
            if (!h || h.status !== 'active' || h.emailVerified === false) return false;
            if (department && h.department?.toLowerCase() !== department.toLowerCase()) return false;
            return true;
          });
          newTeams = validTps.length;
        }

        let newSkills = 0;
        if (type === 'all' || type === 'skill_share') {
          const sps = await SkillPost.find(skillFilter).populate('authorId').lean();
          const validSps = sps.filter((sp) => {
            const a = sp.authorId;
            if (!a || a.status !== 'active' || a.emailVerified === false) return false;
            if (department && a.department?.toLowerCase() !== department.toLowerCase()) return false;
            return true;
          });
          newSkills = validSps.length;
        }

        newPostsCount = Math.min(newTeams + newSkills, 99);
      }
    }

    return res.json({
      success: true,
      data: {
        unreadCount,
        notice,
        newPostsCount,
      },
    });
  } catch (error) {
    return next(error);
  }
}


