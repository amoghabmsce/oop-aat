import mongoose from 'mongoose';
import SkillPost, { SKILL_CATEGORIES } from '../../models/SkillPost.js';
import TeamPost from '../../models/TeamPost.js';
import User from '../../models/User.js';
import { DEPARTMENTS } from '../../../../shared/constants/departments.js';
import { COPILOT_LIMITS } from './constants.js';
import { createProfileProposal } from './proposals.js';

const TEAM_CATEGORIES = ['project', 'hackathon', 'competition', 'study_group'];
const YEAR_OPTIONS = ['1st', '2nd', '3rd', '4th', 'Postgraduate'];
const AVAILABILITY_OPTIONS = ['Open to collaborate', 'Looking for a team', 'Busy'];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateAllowedKeys(args, allowedKeys) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    throw new Error('Invalid tool arguments');
  }
  for (const key of Object.keys(args)) {
    if (!allowedKeys.includes(key)) {
      throw new Error(`Unsupported tool argument: ${key}`);
    }
  }
}

function sanitizeString(val, maxLen = 60) {
  if (typeof val !== 'string') return null;
  const cleaned = val.replace(/[\x00-\x1F\x7F]/g, ' ').trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLen);
}

function sanitizeStringArray(arr, maxItems = 5, maxItemLen = 32, enumList = null) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  for (const item of arr) {
    const s = sanitizeString(item, maxItemLen);
    if (!s) continue;
    if (enumList && !enumList.includes(s)) continue;
    if (!out.includes(s)) out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

/**
 * Public card formatters (never expose email, password, tokens, or private fields).
 */
export function formatSkillPostCard(post) {
  const author =
    post.authorId && typeof post.authorId === 'object' ? post.authorId : null;
  return {
    kind: 'skill_post',
    id: String(post._id),
    title: post.title,
    type: post.type,
    category: post.category,
    tags: Array.isArray(post.tags) ? post.tags : [],
    description: post.description,
    availability: post.availability || '',
    status: post.status,
    author: author
      ? {
          id: String(author._id),
          name: author.name,
          department: author.department || '',
          year: author.yearOfStudy || '',
          avatar: author.avatarUrl || author.avatar || '',
        }
      : null,
    createdAt: post.createdAt ? new Date(post.createdAt).toISOString() : null,
  };
}

export function formatTeamPostCard(post) {
  const host = post.host_id && typeof post.host_id === 'object' ? post.host_id : null;
  return {
    kind: 'team_post',
    id: String(post._id),
    title: post.title,
    tagline: post.tagline || '',
    category: post.category,
    eventName: post.event_name || '',
    eventDate: post.event_date || '',
    eventLocation: post.event_location || '',
    eventMode: post.event_mode || 'campus',
    skills: Array.isArray(post.skills) ? post.skills : [],
    roles: Array.isArray(post.roles) ? post.roles.map((r) => r.name || r) : [],
    teamSize: post.team_size,
    applyBy: post.apply_by || '',
    status: post.status,
    author: host
      ? {
          id: String(host._id),
          name: host.name,
          department: host.department || '',
          year: host.yearOfStudy || '',
          avatar: host.avatarUrl || host.avatar || '',
        }
      : null,
    createdAt: post.created_at ? new Date(post.created_at).toISOString() : null,
  };
}

export function formatPersonCard(user) {
  return {
    kind: 'person',
    id: String(user._id),
    name: user.name,
    username: user.username || '',
    headline: user.headline || '',
    department: user.department || '',
    year: user.yearOfStudy || '',
    availability: user.availabilityStatus || '',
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
    avatar: user.avatarUrl || user.avatar || '',
  };
}

/**
 * Tool 1: search_skill_posts({ query?, categories?, skills?, type? })
 */
export async function searchSkillPostsTool(rawArgs = {}) {
  validateAllowedKeys(rawArgs, ['query', 'categories', 'skills', 'type']);

  const filter = { status: 'open' };
  const queryText = sanitizeString(rawArgs.query, 80);
  const categories = sanitizeStringArray(rawArgs.categories, 4, 30, SKILL_CATEGORIES);
  const skills = sanitizeStringArray(rawArgs.skills, 5, 24);
  const type = sanitizeString(rawArgs.type, 10);

  if (type && ['teach', 'learn'].includes(type)) {
    filter.type = type;
  }
  if (categories.length > 0) {
    filter.category = { $in: categories };
  }
  if (skills.length > 0) {
    const skillRegexes = skills.map((s) => new RegExp(escapeRegex(s), 'i'));
    filter.$or = [
      { tags: { $in: skillRegexes } },
      { title: { $in: skillRegexes } },
      { description: { $in: skillRegexes } },
    ];
  }
  if (queryText) {
    const qRegex = new RegExp(escapeRegex(queryText), 'i');
    const qClause = [{ title: qRegex }, { description: qRegex }, { tags: qRegex }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: qClause }];
      delete filter.$or;
    } else {
      filter.$or = qClause;
    }
  }

  const docs = await SkillPost.find(filter)
    .sort({ createdAt: -1 })
    .limit(COPILOT_LIMITS.TOOL_RESULT_LIMIT)
    .populate('authorId', 'name department yearOfStudy avatarUrl avatar')
    .lean();

  return docs.map(formatSkillPostCard);
}

/**
 * Tool 2: search_team_posts({ skills?, roles?, category?, event_before?, status? })
 */
export async function searchTeamPostsTool(rawArgs = {}) {
  validateAllowedKeys(rawArgs, ['skills', 'roles', 'category', 'event_before', 'status']);

  const status = sanitizeString(rawArgs.status, 10);
  const filter = {
    status: status && ['open', 'closed'].includes(status) ? status : 'open',
  };

  const category = sanitizeString(rawArgs.category, 20);
  if (category && TEAM_CATEGORIES.includes(category)) {
    filter.category = category;
  }

  const eventBefore = sanitizeString(rawArgs.event_before, 10);
  if (eventBefore && /^\d{4}-\d{2}-\d{2}$/.test(eventBefore)) {
    filter.event_date = { $ne: '', $lte: eventBefore };
  }

  const skills = sanitizeStringArray(rawArgs.skills, 5, 24);
  const roles = sanitizeStringArray(rawArgs.roles, 5, 24);
  const orClauses = [];

  if (skills.length > 0) {
    const skillRegexes = skills.map((s) => new RegExp(escapeRegex(s), 'i'));
    orClauses.push(
      { skills: { $in: skillRegexes } },
      { title: { $in: skillRegexes } },
      { description: { $in: skillRegexes } }
    );
  }
  if (roles.length > 0) {
    const roleRegexes = roles.map((r) => new RegExp(escapeRegex(r), 'i'));
    orClauses.push({ 'roles.name': { $in: roleRegexes } });
  }
  if (orClauses.length > 0) {
    filter.$or = orClauses;
  }

  const docs = await TeamPost.find(filter)
    .sort({ created_at: -1 })
    .limit(COPILOT_LIMITS.TOOL_RESULT_LIMIT)
    .populate('host_id', 'name department yearOfStudy avatarUrl avatar')
    .lean();

  return docs.map(formatTeamPostCard);
}

/**
 * Tool 3: search_people({ skills?, department?, yearOfStudy?, availability? })
 */
export async function searchPeopleTool(rawArgs = {}, currentUserId = null) {
  validateAllowedKeys(rawArgs, ['skills', 'department', 'yearOfStudy', 'availability']);

  const filter = { status: 'active' };
  if (currentUserId && mongoose.Types.ObjectId.isValid(currentUserId)) {
    filter._id = { $ne: new mongoose.Types.ObjectId(currentUserId) };
  }

  const department = sanitizeString(rawArgs.department, 50);
  if (department && DEPARTMENTS.includes(department)) {
    filter.department = department;
  }

  const yearOfStudy = sanitizeString(rawArgs.yearOfStudy, 20);
  if (yearOfStudy && YEAR_OPTIONS.includes(yearOfStudy)) {
    filter.yearOfStudy = yearOfStudy;
  }

  const availability = sanitizeString(rawArgs.availability, 30);
  if (availability && AVAILABILITY_OPTIONS.includes(availability)) {
    filter.availabilityStatus = availability;
  }

  const skills = sanitizeStringArray(rawArgs.skills, 5, 24);
  if (skills.length > 0) {
    const skillRegexes = skills.map((s) => new RegExp(escapeRegex(s), 'i'));
    filter.$or = [
      { skillsITeach: { $in: skillRegexes } },
      { skillsIWantToLearn: { $in: skillRegexes } },
      { skillsToShare: { $in: skillRegexes } },
      { skillsToLearn: { $in: skillRegexes } },
      { interests: { $in: skillRegexes } },
      { headline: { $in: skillRegexes } },
    ];
  }

  const docs = await User.find(filter)
    .select(
      'name headline department yearOfStudy availabilityStatus skillsITeach skillsIWantToLearn skillsToShare skillsToLearn interests avatarUrl avatar'
    )
    .limit(COPILOT_LIMITS.TOOL_RESULT_LIMIT)
    .lean();

  return docs.map(formatPersonCard);
}

/**
 * Executes an allowed tool by name with strict validation.
 */
export async function executeCopilotTool(name, args, currentUserId, context = {}) {
  switch (name) {
    case 'search_skill_posts':
      return searchSkillPostsTool(args);
    case 'search_team_posts':
      return searchTeamPostsTool(args);
    case 'search_people':
      return searchPeopleTool(args, currentUserId);
    case 'propose_profile_update':
      return createProfileProposal({
        userId: currentUserId,
        rawArgs: args,
        userMessage: context.userMessage || '',
      });
    default:
      throw new Error(`Unauthorized tool call: ${name}`);
  }
}

/**
 * Hydrates an array of { kind, id, reason } into current public cards.
 * Skips items that no longer exist in MongoDB.
 */
export async function hydrateItems(items = []) {
  if (!Array.isArray(items) || items.length === 0) return [];

  const skillIds = [];
  const teamIds = [];
  const personIds = [];

  for (const item of items) {
    if (!item?.id || !mongoose.Types.ObjectId.isValid(item.id)) continue;
    const oid = new mongoose.Types.ObjectId(item.id);
    if (item.kind === 'skill_post') skillIds.push(oid);
    else if (item.kind === 'team_post') teamIds.push(oid);
    else if (item.kind === 'person') personIds.push(oid);
  }

  const [skills, teams, people] = await Promise.all([
    skillIds.length
      ? SkillPost.find({ _id: { $in: skillIds } })
          .populate('authorId', 'name department yearOfStudy avatarUrl avatar')
          .lean()
      : [],
    teamIds.length
      ? TeamPost.find({ _id: { $in: teamIds } })
          .populate('host_id', 'name department yearOfStudy avatarUrl avatar')
          .lean()
      : [],
    personIds.length
      ? User.find({ _id: { $in: personIds }, status: 'active' })
          .select(
            'name headline department yearOfStudy availabilityStatus skillsITeach skillsIWantToLearn skillsToShare skillsToLearn interests avatarUrl avatar'
          )
          .lean()
      : [],
  ]);

  const cardMap = new Map();
  for (const s of skills) cardMap.set(`skill_post:${s._id}`, formatSkillPostCard(s));
  for (const t of teams) cardMap.set(`team_post:${t._id}`, formatTeamPostCard(t));
  for (const p of people) cardMap.set(`person:${p._id}`, formatPersonCard(p));

  const hydrated = [];
  for (const item of items) {
    const card = cardMap.get(`${item.kind}:${item.id}`);
    if (!card) continue;
    hydrated.push({
      kind: item.kind,
      id: String(item.id),
      reason: item.reason || '',
      card,
    });
  }
  return hydrated;
}

/**
 * Gemini FunctionDeclaration definitions for the 3 allowed tools.
 */
export const COPILOT_TOOL_DECLARATIONS = [
  {
    name: 'search_skill_posts',
    description:
      'Search open Skill Share posts on Campus Connect by keyword query, categories, skills, or teach/learn type.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: { type: 'STRING', description: 'Optional keyword query.' },
        categories: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: `Allowed categories: ${SKILL_CATEGORIES.join(', ')}.`,
        },
        skills: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: 'Skill tags to match.',
        },
        type: {
          type: 'STRING',
          enum: ['teach', 'learn'],
          description: 'Filter by teach or learn posts.',
        },
      },
    },
  },
  {
    name: 'search_team_posts',
    description:
      'Search Team requests, project teams, hackathons, competitions, and study groups on Campus Connect.',
    parameters: {
      type: 'OBJECT',
      properties: {
        skills: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: 'Required skills to match.',
        },
        roles: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: 'Open role names to match.',
        },
        category: {
          type: 'STRING',
          enum: TEAM_CATEGORIES,
          description: 'Team post category.',
        },
        event_before: {
          type: 'STRING',
          description: 'Optional YYYY-MM-DD upper bound on event date.',
        },
        status: {
          type: 'STRING',
          enum: ['open', 'closed'],
          description: 'Post status (defaults to open).',
        },
      },
    },
  },
  {
    name: 'search_people',
    description:
      'Search active students and collaborators on Campus Connect by skills, department, yearOfStudy, or availability.',
    parameters: {
      type: 'OBJECT',
      properties: {
        skills: {
          type: 'ARRAY',
          items: { type: 'STRING' },
          description: 'Skills or interests to match.',
        },
        department: {
          type: 'STRING',
          enum: DEPARTMENTS,
          description: 'Academic department.',
        },
        yearOfStudy: {
          type: 'STRING',
          enum: YEAR_OPTIONS,
          description: 'Academic year of study.',
        },
        availability: {
          type: 'STRING',
          enum: AVAILABILITY_OPTIONS,
          description: 'Collaboration availability status.',
        },
      },
    },
  },
  {
    name: 'propose_profile_update',
    description:
      'Create a pending profile update proposal for the signed-in user to review and confirm. Never writes directly. Only propose values explicitly stated by the user or from their existing profile.',
    parameters: {
      type: 'OBJECT',
      properties: {
        headline: {
          type: 'STRING',
          description: 'Short profile headline (max 80 chars).',
        },
        bio: { type: 'STRING', description: 'Profile bio (max 300 chars).' },
        location: {
          type: 'STRING',
          description: 'Campus or city location (max 60 chars).',
        },
        pronouns: {
          type: 'STRING',
          enum: ['she/her', 'he/him', 'they/them', 'Other', 'Prefer not to say'],
        },
        availabilityStatus: {
          type: 'STRING',
          enum: ['Open to collaborate', 'Looking for a team', 'Busy'],
        },
        department: {
          type: 'STRING',
          enum: DEPARTMENTS,
        },
        yearOfStudy: {
          type: 'STRING',
          enum: YEAR_OPTIONS,
        },
        interests: { type: 'ARRAY', items: { type: 'STRING' } },
        skillsITeach: { type: 'ARRAY', items: { type: 'STRING' } },
        skillsIWantToLearn: { type: 'ARRAY', items: { type: 'STRING' } },
      },
    },
  },
];
