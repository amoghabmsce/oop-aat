import mongoose from 'mongoose';
import TeamPost from '../models/TeamPost.js';
import TeamMember from '../models/TeamMember.js';
import User from '../models/User.js';
import { getTodayInCampusTz, isDateInPast, isBeforeDate } from '../config/campus.js';
import { sanitizePlainText } from '../utils/profileValidation.js';
import { notify } from '../utils/notifications.js';
import { cascadeTeamPostDelete } from '../services/retention/cascades.js';

const ALLOWED_QUERY_FIELDS = new Set(['q', 'view', 'cursor', 'limit']);
const ALLOWED_CREATE_FIELDS = new Set([
  'status',
  'draft_id',
  'event_name',
  'event_date',
  'event_location',
  'title',
  'description',
  'category',
  'tagline',
  'progress_so_far',
  'next_milestone',
  'event_mode',
  'event_mode_note',
  'prize_pool',
  'perks_note',
  'project_link',
  'host_role',
  'roles',
  'skills',
  'team_size',
  'apply_by',
  // Backward compatibility alias keys
  'track',
  'scope_completed',
  'scope_upcoming',
]);

export const normalizeCategory = (cat) => {
  if (!cat) return 'project';
  const c = String(cat).toLowerCase().trim();
  if (['hackathon', 'hackathon team'].includes(c)) return 'hackathon';
  if (['project', 'project team', 'course project', 'team building'].includes(c))
    return 'project';
  if (['competition', 'competition team', 'robotics'].includes(c)) return 'competition';
  if (['study_group', 'study group', 'research collaboration'].includes(c))
    return 'study_group';
  return 'project';
};

export const normalizeEventMode = (mode) => {
  if (!mode) return 'campus';
  const m = String(mode).toLowerCase().trim();
  if (m.includes('online') || m.includes('virtual')) return 'online';
  if (m.includes('hybrid')) return 'hybrid';
  if (m.includes('campus') || m.includes('in-person')) return 'campus';
  return 'campus';
};

export const normalizeRoles = (rawRoles) => {
  if (!Array.isArray(rawRoles)) return [];
  return rawRoles
    .map((r) => {
      if (typeof r === 'string') {
        const cleanName = sanitizePlainText(r).slice(0, 24);
        return cleanName ? { name: cleanName, skills: [] } : null;
      }
      if (r && typeof r === 'object') {
        const cleanName = sanitizePlainText(String(r.name || '')).slice(0, 24);
        if (!cleanName) return null;
        const skills = Array.isArray(r.skills)
          ? r.skills
              .map((s) => sanitizePlainText(String(s)).slice(0, 24))
              .filter(Boolean)
              .slice(0, 5)
          : [];
        return { name: cleanName, skills };
      }
      return null;
    })
    .filter(Boolean)
    .slice(0, 5);
};

const requestError = (message, code = 'INVALID_INPUT', statusCode = 400) => {
  const error = new Error(message);
  error.code = code;
  error.statusCode = statusCode;
  return error;
};

const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(String(id));

/**
 * Transaction runner with graceful fallback for standalone MongoDB instances
 */
const runInTransaction = async (fn) => {
  let session = null;
  try {
    session = await mongoose.startSession();
    session.startTransaction();
    const result = await fn(session);
    await session.commitTransaction();
    return result;
  } catch (err) {
    if (session && session.inTransaction()) {
      try {
        await session.abortTransaction();
      } catch {
        // Ignore abort error
      }
    }
    if (
      err.message &&
      (err.message.includes('replica set') ||
        err.message.includes('Transaction numbers') ||
        err.message.includes('Transactions are not supported'))
    ) {
      return await fn(null);
    }
    throw err;
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

/**
 * Formats a user into a public Person object (never emails or phone numbers).
 */
export const formatPerson = (user) => {
  if (!user) return null;
  const id = user._id ? String(user._id) : String(user.id || '');
  return {
    id,
    name: sanitizePlainText(user.name || 'Campus Student'),
    username: user.username || '',
    department: sanitizePlainText(user.department || ''),
    year: user.yearOfStudy || '',
    avatar: user.avatarUrl || user.avatar || '',
  };
};

/**
 * Counts how many teams a user is currently a member of (excluding teams they host).
 */
export const countUserNonHostTeams = async (userId, session = null) => {
  const query = TeamMember.find({ user_id: userId, status: 'member' });
  if (session) query.session(session);
  const memberships = await query.populate('post_id', 'host_id').lean().exec();

  return memberships.filter(
    (m) => m.post_id && String(m.post_id.host_id) !== String(userId)
  ).length;
};

/**
 * Computes derived flags and viewerState for a post.
 */
export const computePostState = (post, memberRows = [], currentUserId = null) => {
  const today = getTodayInCampusTz();
  const members = memberRows.filter((m) => m.status === 'member');
  const member_count = members.length;
  const is_full = member_count >= post.team_size;
  const is_expired = post.apply_by < today;
  const is_closed = post.status === 'closed' || is_expired;

  let viewerState = 'none';
  if (currentUserId && post.host_id) {
    const sCurrentUserId = String(currentUserId);
    const sHostId = String(post.host_id?._id || post.host_id);
    if (sHostId === sCurrentUserId) {
      viewerState = 'host';
    } else {
      const userRow = memberRows.find((m) => {
        const uid = m.user_id?._id || m.user_id;
        return uid ? String(uid) === sCurrentUserId : false;
      });
      if (userRow) {
        viewerState = userRow.status;
      }
    }
  }

  const isOpenGroup = !is_closed && !is_full;

  return {
    member_count,
    is_full,
    is_expired,
    is_closed,
    isOpenGroup,
    viewerState,
  };
};

/**
 * GET /api/teammates
 */
export const listPosts = async (req, res, next) => {
  try {
    const keys = Object.keys(req.query);
    if (keys.some((k) => !ALLOWED_QUERY_FIELDS.has(k))) {
      return next(requestError('Unsupported query parameter.', 'INVALID_QUERY', 400));
    }

    const currentUserId = req.user.id;
    const view = req.query.view || 'all';
    if (!['all', 'mine', 'joined', 'drafts'].includes(view)) {
      return next(requestError('Invalid view filter.', 'INVALID_VIEW', 400));
    }

    let limit = 10;
    if (req.query.limit !== undefined) {
      if (!/^\d+$/.test(req.query.limit) || Number(req.query.limit) < 1) {
        return next(
          requestError('Limit must be a positive number.', 'INVALID_LIMIT', 400)
        );
      }
      limit = Math.min(Number(req.query.limit), 20);
    }

    const q = req.query.q ? String(req.query.q).trim() : '';

    // Step 1: Base Filter by View
    let baseFilter = {};
    if (view === 'mine') {
      baseFilter.host_id = currentUserId;
      baseFilter.status = { $in: ['open', 'closed'] };
    } else if (view === 'joined') {
      const joinedRows = await TeamMember.find({
        user_id: currentUserId,
        status: 'member',
      }).lean();
      const postIds = joinedRows.map((r) => r.post_id);
      baseFilter._id = { $in: postIds };
      baseFilter.host_id = { $ne: currentUserId };
      baseFilter.status = { $in: ['open', 'closed'] };
    } else if (view === 'drafts') {
      baseFilter.host_id = currentUserId;
      baseFilter.status = 'draft';
    } else {
      // 'all'
      baseFilter.status = { $in: ['open', 'closed'] };
    }

    // Step 2: Search Query over event_name, title, description, roles, skills, and host name
    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');

      const matchingUsers = await User.find({ name: regex }).select('_id').lean();
      const matchingUserIds = matchingUsers.map((u) => u._id);

      const searchOr = [
        { title: regex },
        { event_name: regex },
        { event_location: regex },
        { description: regex },
        { roles: regex },
        { skills: regex },
      ];
      if (matchingUserIds.length > 0) {
        searchOr.push({ host_id: { $in: matchingUserIds } });
      }

      if (baseFilter.$or) {
        baseFilter = { $and: [baseFilter, { $or: searchOr }] };
      } else {
        baseFilter.$or = searchOr;
      }
    }

    // Fetch matching posts populated with host info
    const allMatchingPosts = await TeamPost.find(baseFilter)
      .populate('host_id', 'name department yearOfStudy avatarUrl avatar')
      .sort({ created_at: -1, _id: -1 })
      .lean()
      .exec();

    // Fetch all team_members for these posts to compute derived state
    const postIds = allMatchingPosts.map((p) => p._id);
    const memberRows = await TeamMember.find({ post_id: { $in: postIds } })
      .populate('user_id', 'name department yearOfStudy avatarUrl avatar')
      .lean()
      .exec();

    const membersByPost = new Map();
    for (const row of memberRows) {
      const pid = String(row.post_id);
      if (!membersByPost.has(pid)) membersByPost.set(pid, []);
      membersByPost.get(pid).push(row);
    }

    // Categorize into two buckets: Open first, then Closed/Full/Expired
    const openBucket = [];
    const closedBucket = [];

    for (const post of allMatchingPosts) {
      const postMembers = membersByPost.get(String(post._id)) || [];
      const derived = computePostState(post, postMembers, currentUserId);
      const serialized = {
        id: String(post._id),
        host: formatPerson(post.host_id),
        event_name: post.event_name,
        eventName: post.event_name,
        event_date: post.event_date,
        eventDate: post.event_date,
        event_location: post.event_location,
        eventLocation: post.event_location,
        title: post.title,
        description: post.description,
        roles: normalizeRoles(post.roles),
        skills: post.skills || [],
        team_size: post.team_size,
        teamSize: post.team_size,
        apply_by: post.apply_by,
        applyBy: post.apply_by,
        category: post.category || 'project',
        track: post.category || post.track || 'project',
        tagline: post.tagline || '',
        progress_so_far: post.progress_so_far || post.scope_completed || '',
        scope_completed: post.progress_so_far || post.scope_completed || '',
        scopeCompleted: post.progress_so_far || post.scope_completed || '',
        next_milestone: post.next_milestone || post.scope_upcoming || '',
        scope_upcoming: post.next_milestone || post.scope_upcoming || '',
        scopeUpcoming: post.next_milestone || post.scope_upcoming || '',
        event_mode: post.event_mode || 'campus',
        eventMode: post.event_mode || 'campus',
        event_mode_note: post.event_mode_note || '',
        prize_pool: post.prize_pool || '',
        prizePool: post.prize_pool || '',
        perks_note: post.perks_note || '',
        project_link: post.project_link || '',
        host_role: post.host_role || '',
        status: post.status,
        member_count: derived.member_count,
        memberCount: derived.member_count,
        is_full: derived.is_full,
        isFull: derived.is_full,
        is_expired: derived.is_expired,
        isExpired: derived.is_expired,
        is_closed: derived.is_closed,
        isClosed: derived.is_closed,
        members: postMembers
          .filter((m) => m.status === 'member')
          .slice(0, 3)
          .map((m) => formatPerson(m.user_id)),
        viewerState: derived.viewerState,
        created_at: post.created_at,
        createdAt: post.created_at,
        updated_at: post.updated_at,
        updatedAt: post.updated_at,
      };

      if (derived.isOpenGroup) {
        openBucket.push(serialized);
      } else {
        closedBucket.push(serialized);
      }
    }

    // Open first (newest first), then closed/full/expired (newest first)
    const combinedSorted = [...openBucket, ...closedBucket];

    // Cursor pagination (offset index based on base64 cursor)
    let startIndex = 0;
    if (req.query.cursor) {
      try {
        const decoded = JSON.parse(
          Buffer.from(req.query.cursor, 'base64url').toString('utf8')
        );
        if (typeof decoded.index === 'number') {
          startIndex = decoded.index;
        }
      } catch {
        return next(requestError('Cursor is invalid.', 'INVALID_CURSOR', 400));
      }
    }

    const items = combinedSorted.slice(startIndex, startIndex + limit);
    const nextIndex = startIndex + limit;
    const nextCursor =
      nextIndex < combinedSorted.length
        ? Buffer.from(JSON.stringify({ index: nextIndex })).toString('base64url')
        : null;

    const myTeamCount = await countUserNonHostTeams(currentUserId);
    const today = getTodayInCampusTz();

    const activeOpportunities = allMatchingPosts.filter(
      (p) => p.status === 'open' && !isDateInPast(p.apply_by, today)
    ).length;
    const hostedCount = allMatchingPosts.filter(
      (p) =>
        p.status !== 'draft' &&
        String(p.host_id?._id || p.host_id) === String(currentUserId)
    ).length;
    const openTeamsCount = openBucket.length;

    return res.json({
      success: true,
      data: {
        items,
        nextCursor,
        total: combinedSorted.length,
        myTeamCount,
        stats: {
          activeOpportunities,
          hostedCount,
          openTeamsCount,
        },
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/teammates/:id
 */
export const getPost = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return next(requestError('Team request not found.', 'NOT_FOUND', 404));
    }

    const post = await TeamPost.findById(id)
      .populate('host_id', 'name department yearOfStudy avatarUrl avatar')
      .lean()
      .exec();

    if (!post) {
      return next(requestError('Team request not found.', 'NOT_FOUND', 404));
    }

    const currentUserId = req.user.id;
    const isHost = String(post.host_id._id) === String(currentUserId);
    const isAdmin = req.user.role === 'admin';

    if (post.status === 'draft' && !isHost && !isAdmin) {
      return next(requestError('Team request not found.', 'NOT_FOUND', 404));
    }

    const memberRows = await TeamMember.find({ post_id: post._id })
      .populate(
        'user_id',
        'name department yearOfStudy avatarUrl avatar skillsITeach skillsToShare'
      )
      .lean()
      .exec();

    const derived = computePostState(post, memberRows, currentUserId);

    // Members list: all rows with status 'member'
    const members = memberRows
      .filter((r) => r.status === 'member')
      .map((r) => ({
        ...formatPerson(r.user_id),
        is_host: String(r.user_id._id) === String(post.host_id._id),
      }));

    // Applicants list: host only, sorted newest application first
    let applicants = undefined;
    if (isHost) {
      const pendingRows = memberRows
        .filter((r) => r.status === 'pending')
        .sort(
          (a, b) =>
            new Date(b.created_at || b.createdAt) - new Date(a.created_at || a.createdAt)
        );
      applicants = await Promise.all(
        pendingRows.map(async (r) => {
          const applicantNonHostTeams = await countUserNonHostTeams(r.user_id._id);
          const userSkills = [
            ...(r.user_id.skillsITeach || []),
            ...(r.user_id.skillsToShare || []),
          ];
          return {
            ...formatPerson(r.user_id),
            skills: Array.from(new Set(userSkills)).slice(0, 5),
            applied_at: r.created_at,
            in_three_teams: applicantNonHostTeams >= 3,
          };
        })
      );
    }

    const myTeamCount = await countUserNonHostTeams(currentUserId);

    return res.json({
      success: true,
      data: {
        post: {
          id: String(post._id),
          host: formatPerson(post.host_id),
          event_name: post.event_name,
          eventName: post.event_name,
          event_date: post.event_date,
          eventDate: post.event_date,
          event_location: post.event_location,
          eventLocation: post.event_location,
          title: post.title,
          description: post.description,
          roles: normalizeRoles(post.roles),
          skills: post.skills || [],
          team_size: post.team_size,
          teamSize: post.team_size,
          apply_by: post.apply_by,
          applyBy: post.apply_by,
          category: normalizeCategory(post.category),
          track: normalizeCategory(post.category || post.track),
          tagline: post.tagline || '',
          progress_so_far: post.progress_so_far || post.scope_completed || '',
          scope_completed: post.progress_so_far || post.scope_completed || '',
          scopeCompleted: post.progress_so_far || post.scope_completed || '',
          next_milestone: post.next_milestone || post.scope_upcoming || '',
          scope_upcoming: post.next_milestone || post.scope_upcoming || '',
          scopeUpcoming: post.next_milestone || post.scope_upcoming || '',
          event_mode: normalizeEventMode(post.event_mode),
          eventMode: normalizeEventMode(post.event_mode),
          event_mode_note:
            post.event_mode_note ||
            (post.event_mode && !['campus', 'online', 'hybrid'].includes(post.event_mode)
              ? post.event_mode
              : ''),
          prize_pool: post.prize_pool || '',
          prizePool: post.prize_pool || '',
          perks_note: post.perks_note || '',
          project_link: post.project_link || '',
          host_role: post.host_role || '',
          status: post.status,
          member_count: derived.member_count,
          memberCount: derived.member_count,
          is_full: derived.is_full,
          isFull: derived.is_full,
          is_expired: derived.is_expired,
          isExpired: derived.is_expired,
          is_closed: derived.is_closed,
          isClosed: derived.is_closed,
          members,
          viewerState: derived.viewerState,
          created_at: post.created_at,
          createdAt: post.created_at,
          updated_at: post.updated_at,
          updatedAt: post.updated_at,
        },
        members,
        applicants,
        myTeamCount,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/teammates/my-team-count
 */
export const getMyTeamCount = async (req, res, next) => {
  try {
    const count = await countUserNonHostTeams(req.user.id);
    return res.json({ success: true, data: { count } });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/teammates
 */
export const createPost = async (req, res, next) => {
  try {
    const bodyKeys = Object.keys(req.body || {});
    if (bodyKeys.some((k) => !ALLOWED_CREATE_FIELDS.has(k))) {
      return next(requestError('Unknown fields in payload.', 'INVALID_FIELDS', 400));
    }

    const {
      status = 'open',
      draft_id,
      event_name,
      event_date,
      event_location,
      title,
      description,
      roles = [],
      skills = [],
      team_size,
      apply_by,
      category,
      tagline,
      progress_so_far,
      next_milestone,
      event_mode,
      event_mode_note,
      prize_pool,
      perks_note,
      project_link,
      host_role,
      track,
      scope_completed,
      scope_upcoming,
    } = req.body;

    const isDraft = status === 'draft';
    const sEventName = sanitizePlainText(event_name || '');
    const sEventLocation = sanitizePlainText(event_location || '');
    const sTitle = sanitizePlainText(title || '');
    const sDescription = sanitizePlainText(description || '');
    const sCategory = normalizeCategory(category || track);
    const sTagline = sanitizePlainText(tagline || '').slice(0, 100);
    const sProgressSoFar = sanitizePlainText(
      progress_so_far || scope_completed || ''
    ).slice(0, 300);
    const sNextMilestone = sanitizePlainText(
      next_milestone || scope_upcoming || ''
    ).slice(0, 300);
    const sEventMode = normalizeEventMode(event_mode);
    const sEventModeNote = sanitizePlainText(event_mode_note || '').slice(0, 60);
    const sPrizePool = sanitizePlainText(prize_pool || '').slice(0, 40);
    const sPerksNote = sanitizePlainText(perks_note || '').slice(0, 200);
    const sHostRole = sanitizePlainText(host_role || '').slice(0, 24);
    const sProjectLink = sanitizePlainText(project_link || '').trim();

    if (sProjectLink && !/^https?:\/\/.+/i.test(sProjectLink)) {
      return next(
        requestError(
          'Project link must be a valid http or https URL.',
          'INVALID_PROJECT_LINK',
          400
        )
      );
    }

    if (!isDraft) {
      if (!sEventName || sEventName.length > 80) {
        return next(
          requestError(
            'Event name is required (max 80 chars).',
            'INVALID_EVENT_NAME',
            400
          )
        );
      }
      if (!sEventLocation || sEventLocation.length > 80) {
        return next(
          requestError(
            'Event location is required (max 80 chars).',
            'INVALID_EVENT_LOCATION',
            400
          )
        );
      }
      if (!sTitle || sTitle.length > 80) {
        return next(
          requestError('Project title is required (max 80 chars).', 'INVALID_TITLE', 400)
        );
      }
      if (!sDescription || sDescription.length > 500) {
        return next(
          requestError(
            'Description is required (max 500 chars).',
            'INVALID_DESCRIPTION',
            400
          )
        );
      }

      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(event_date) || !dateRegex.test(apply_by)) {
        return next(
          requestError('Dates must be in YYYY-MM-DD format.', 'INVALID_DATE_FORMAT', 400)
        );
      }

      const today = getTodayInCampusTz();
      if (isDateInPast(event_date, today)) {
        return next(
          requestError('Event date cannot be in the past.', 'PAST_EVENT_DATE', 400)
        );
      }
      if (isDateInPast(apply_by, today)) {
        return next(
          requestError('Apply-by date cannot be in the past.', 'PAST_APPLY_BY', 400)
        );
      }
      if (isBeforeDate(event_date, apply_by)) {
        return next(
          requestError(
            'Apply-by date must be on or before the event date.',
            'APPLY_BY_AFTER_EVENT',
            400
          )
        );
      }
    } else {
      if (sEventName.length > 80) {
        return next(
          requestError(
            'Event name cannot exceed 80 characters.',
            'INVALID_EVENT_NAME',
            400
          )
        );
      }
      if (sEventLocation.length > 80) {
        return next(
          requestError(
            'Event location cannot exceed 80 characters.',
            'INVALID_EVENT_LOCATION',
            400
          )
        );
      }
      if (sTitle.length > 80) {
        return next(
          requestError('Project title cannot exceed 80 characters.', 'INVALID_TITLE', 400)
        );
      }
      if (sDescription.length > 500) {
        return next(
          requestError(
            'Description cannot exceed 500 characters.',
            'INVALID_DESCRIPTION',
            400
          )
        );
      }
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (event_date && !dateRegex.test(event_date)) {
        return next(
          requestError(
            'Event date must be in YYYY-MM-DD format.',
            'INVALID_DATE_FORMAT',
            400
          )
        );
      }
      if (apply_by && !dateRegex.test(apply_by)) {
        return next(
          requestError(
            'Apply-by date must be in YYYY-MM-DD format.',
            'INVALID_DATE_FORMAT',
            400
          )
        );
      }
    }

    const numTeamSize =
      team_size !== undefined && team_size !== '' ? Number(team_size) : 4;
    if (!Number.isInteger(numTeamSize) || numTeamSize < 2 || numTeamSize > 10) {
      return next(
        requestError(
          'Team size must be an integer between 2 and 10.',
          'INVALID_TEAM_SIZE',
          400
        )
      );
    }

    if (!Array.isArray(roles) || roles.length > 5) {
      return next(
        requestError('Roles must be an array of up to 5 items.', 'INVALID_ROLES', 400)
      );
    }
    for (const r of roles) {
      if (typeof r === 'string' && r.length > 24) {
        return next(
          requestError('Role tags cannot exceed 24 characters.', 'ROLE_TOO_LONG', 400)
        );
      }
      if (r && typeof r === 'object') {
        if (r.name && String(r.name).length > 24) {
          return next(
            requestError('Role tags cannot exceed 24 characters.', 'ROLE_TOO_LONG', 400)
          );
        }
        if (Array.isArray(r.skills)) {
          if (r.skills.length > 5) {
            return next(
              requestError(
                'Cannot specify more than 5 skills per role.',
                'TOO_MANY_ROLE_SKILLS',
                400
              )
            );
          }
          for (const sk of r.skills) {
            if (String(sk).length > 24) {
              return next(
                requestError(
                  'Skill tags cannot exceed 24 characters.',
                  'SKILL_TOO_LONG',
                  400
                )
              );
            }
          }
        }
      }
    }
    const cleanRoles = normalizeRoles(roles);

    if (!Array.isArray(skills) || skills.length > 10 || (!isDraft && skills.length < 1)) {
      return next(
        requestError('Provide between 1 and 10 skills.', 'INVALID_SKILLS', 400)
      );
    }

    // De-duplicate skills case-insensitively
    const seenSkills = new Set();
    const cleanSkills = [];
    for (const sk of skills) {
      const sanitized = sanitizePlainText(String(sk));
      if (!sanitized) continue;
      if (sanitized.length > 24) {
        return next(
          requestError('Skill tags cannot exceed 24 characters.', 'SKILL_TOO_LONG', 400)
        );
      }
      const lower = sanitized.toLowerCase();
      if (!seenSkills.has(lower)) {
        seenSkills.add(lower);
        cleanSkills.push(sanitized);
      }
    }
    if (!isDraft && (cleanSkills.length < 1 || cleanSkills.length > 10)) {
      return next(
        requestError('Provide between 1 and 10 unique skills.', 'INVALID_SKILLS', 400)
      );
    }

    const hostId = req.user.id;
    const finalTitle = sTitle || (isDraft ? 'Untitled Draft' : 'Untitled Project');
    const finalStatus = isDraft ? 'draft' : 'open';

    // If draft_id is provided, check if updating an existing draft
    if (draft_id && isValidObjectId(draft_id)) {
      const existingDraft = await TeamPost.findOne({ _id: draft_id, host_id: hostId });
      if (existingDraft) {
        existingDraft.set({
          event_name: sEventName,
          event_date: event_date || '',
          event_location: sEventLocation,
          title: finalTitle,
          description: sDescription,
          category: sCategory,
          tagline: sTagline,
          progress_so_far: sProgressSoFar,
          next_milestone: sNextMilestone,
          event_mode: sEventMode,
          event_mode_note: sEventModeNote,
          prize_pool: sPrizePool,
          perks_note: sPerksNote,
          project_link: sProjectLink,
          host_role: sHostRole,
          roles: cleanRoles,
          skills: cleanSkills,
          team_size: numTeamSize,
          apply_by: apply_by || '',
          track: sCategory,
          scope_completed: sProgressSoFar,
          scope_upcoming: sNextMilestone,
          status: finalStatus,
        });
        await existingDraft.save();

        const hostMember = await TeamMember.findOne({
          post_id: existingDraft._id,
          user_id: hostId,
        });
        if (!hostMember) {
          await TeamMember.create({
            post_id: existingDraft._id,
            user_id: hostId,
            status: 'member',
          });
        }

        return res.status(200).json({
          success: true,
          data: {
            id: String(existingDraft._id),
          },
        });
      }
    }

    const result = await runInTransaction(async (session) => {
      const postDocs = await TeamPost.create(
        [
          {
            host_id: hostId,
            event_name: sEventName,
            event_date: event_date || '',
            event_location: sEventLocation,
            title: finalTitle,
            description: sDescription,
            category: sCategory,
            tagline: sTagline,
            progress_so_far: sProgressSoFar,
            next_milestone: sNextMilestone,
            event_mode: sEventMode,
            event_mode_note: sEventModeNote,
            prize_pool: sPrizePool,
            perks_note: sPerksNote,
            project_link: sProjectLink,
            host_role: sHostRole,
            roles: cleanRoles,
            skills: cleanSkills,
            team_size: numTeamSize,
            apply_by: apply_by || '',
            track: sCategory,
            scope_completed: sProgressSoFar,
            scope_upcoming: sNextMilestone,
            status: finalStatus,
          },
        ],
        session ? { session } : {}
      );
      const post = postDocs[0];

      await TeamMember.create(
        [
          {
            post_id: post._id,
            user_id: hostId,
            status: 'member',
          },
        ],
        session ? { session } : {}
      );

      return post;
    });

    return res.status(201).json({
      success: true,
      data: {
        id: String(result._id),
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/teammates/:id/status (Close or Reopen)
 */
export const setStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    if (!['open', 'closed'].includes(status)) {
      return next(requestError('Status must be open or closed.', 'INVALID_STATUS', 400));
    }

    const post = await TeamPost.findById(id);
    if (!post) {
      return next(requestError('Team request not found.', 'NOT_FOUND', 404));
    }
    if (String(post.host_id) !== String(req.user.id)) {
      return next(
        requestError('Only the host can change post status.', 'FORBIDDEN', 403)
      );
    }

    if (status === 'open') {
      const today = getTodayInCampusTz();
      if (post.apply_by < today) {
        return next(requestError('Change the apply-by date to reopen.', 'EXPIRED', 400));
      }
    }

    await TeamPost.updateOne({ _id: post._id }, { $set: { status } });

    return res.json({ success: true, data: { status } });
  } catch (err) {
    return next(err);
  }
};

/**
 * DELETE /api/teammates/:id
 */
export const deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const post = await TeamPost.findById(id);
    if (!post) {
      return next(requestError('Team request not found.', 'NOT_FOUND', 404));
    }

    const isHost = String(post.host_id) === String(req.user.id);
    const isAdmin = req.user.role === 'admin';
    if (!isHost && !isAdmin) {
      return next(requestError('You cannot delete this team request.', 'FORBIDDEN', 403));
    }

    if (!isAdmin && isHost) {
      const postAgeMs = Date.now() - new Date(post.created_at).getTime();
      const ONE_DAY_MS = 24 * 60 * 60 * 1000;
      if (postAgeMs > ONE_DAY_MS) {
        return next(
          requestError(
            'Posts older than 24 hours cannot be deleted by the host. Please contact an admin to delete it.',
            'DELETE_WINDOW_EXPIRED',
            403
          )
        );
      }
    }

    await cascadeTeamPostDelete(post);

    notify({
      type: 'post_deleted',
      postId: id,
      actorId: req.user.id,
    });

    return res.json({ success: true, data: { id } });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/teammates/:id/join (Request to join)
 */
export const requestToJoin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const post = await TeamPost.findById(id);
    if (!post) {
      return next(requestError('Team request not found.', 'NOT_FOUND', 404));
    }

    if (String(post.host_id) === String(userId)) {
      return next(requestError('You cannot join your own team.', 'FORBIDDEN', 403));
    }

    const today = getTodayInCampusTz();
    if (post.status === 'closed' || post.apply_by < today) {
      return next(requestError('This team request is closed or expired.', 'CLOSED', 400));
    }

    const members = await TeamMember.find({ post_id: post._id });
    const acceptedMembers = members.filter((m) => m.status === 'member');
    if (acceptedMembers.length >= post.team_size) {
      return next(requestError('This team is already full.', 'FULL', 400));
    }

    const existingRow = members.find((m) => String(m.user_id) === String(userId));
    if (existingRow) {
      return next(
        requestError('You have already requested or joined this team.', 'DUPLICATE', 400)
      );
    }

    const myNonHostTeams = await countUserNonHostTeams(userId);
    if (myNonHostTeams >= 3) {
      return next(
        requestError("You're in 3 teams. Leave one to join another.", 'LIMIT', 400)
      );
    }

    await TeamMember.create({
      post_id: post._id,
      user_id: userId,
      status: 'pending',
    });

    notify({
      type: 'join_request_received',
      postId: String(post._id),
      userId: String(post.host_id),
      actorId: String(userId),
    });

    return res.status(201).json({ success: true, data: { status: 'pending' } });
  } catch (err) {
    if (err.code === 11000) {
      return next(
        requestError('You have already applied to this team.', 'DUPLICATE', 400)
      );
    }
    return next(err);
  }
};

/**
 * DELETE /api/teammates/:id/join (Cancel pending request)
 */
export const cancelRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const memberRow = await TeamMember.findOne({
      post_id: id,
      user_id: userId,
      status: 'pending',
    });

    if (!memberRow) {
      return next(requestError('No pending request found.', 'NOT_FOUND', 404));
    }

    await memberRow.deleteOne();
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/teammates/:id/applicants/:userId/admit
 */
export const admitApplicant = async (req, res, next) => {
  try {
    const { id, userId } = req.params;
    const hostId = req.user.id;

    const result = await runInTransaction(async (session) => {
      const postQuery = TeamPost.findById(id);
      if (session) postQuery.session(session);
      const post = await postQuery.exec();

      if (!post) {
        throw requestError('Team request not found.', 'NOT_FOUND', 404);
      }
      if (String(post.host_id) !== String(hostId)) {
        throw requestError('Only the host can admit applicants.', 'FORBIDDEN', 403);
      }

      const membersQuery = TeamMember.find({ post_id: post._id });
      if (session) membersQuery.session(session);
      const members = await membersQuery.exec();

      const memberCount = members.filter((m) => m.status === 'member').length;
      if (memberCount >= post.team_size) {
        throw requestError('This team is already full.', 'FULL', 400);
      }

      const applicantTeams = await countUserNonHostTeams(userId, session);
      if (applicantTeams >= 3) {
        throw requestError(
          'This applicant is already in 3 teams.',
          'APPLICANT_LIMIT',
          400
        );
      }

      const applicantRow = members.find((m) => String(m.user_id) === String(userId));
      if (!applicantRow) {
        throw requestError('Applicant request not found.', 'NOT_FOUND', 404);
      }

      applicantRow.status = 'member';
      if (session) {
        await applicantRow.save({ session });
      } else {
        await applicantRow.save();
      }

      return { post, becameFull: memberCount + 1 >= post.team_size };
    });

    notify({
      type: 'join_request_accepted',
      postId: String(id),
      userId: String(userId),
      actorId: String(hostId),
    });

    if (result.becameFull) {
      notify({
        type: 'team_full',
        postId: String(id),
        userId: String(hostId),
        actorId: String(userId),
        metadata: { postTitle: result.post.title },
        dedupeKey: `team_full:${id}`,
      });
    }

    return res.json({ success: true, data: { status: 'member' } });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/teammates/:id/applicants/:userId/decline
 */
export const declineApplicant = async (req, res, next) => {
  try {
    const { id, userId } = req.params;
    const hostId = req.user.id;

    const post = await TeamPost.findById(id);
    if (!post) {
      return next(requestError('Team request not found.', 'NOT_FOUND', 404));
    }
    if (String(post.host_id) !== String(hostId)) {
      return next(
        requestError('Only the host can decline applicants.', 'FORBIDDEN', 403)
      );
    }

    const applicantRow = await TeamMember.findOne({ post_id: post._id, user_id: userId });
    if (!applicantRow) {
      return next(requestError('Applicant not found.', 'NOT_FOUND', 404));
    }

    applicantRow.status = 'declined';
    await applicantRow.save();

    notify({
      type: 'join_request_declined',
      postId: String(id),
      userId: String(userId),
      actorId: String(hostId),
    });

    return res.json({ success: true, data: { status: 'declined' } });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/teammates/:id/leave
 */
export const leaveTeam = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const post = await TeamPost.findById(id);
    if (!post) {
      return next(requestError('Team request not found.', 'NOT_FOUND', 404));
    }
    if (String(post.host_id) === String(userId)) {
      return next(
        requestError('The host cannot leave their own team.', 'FORBIDDEN', 403)
      );
    }

    const memberRow = await TeamMember.findOne({
      post_id: post._id,
      user_id: userId,
      status: 'member',
    });
    if (!memberRow) {
      return next(
        requestError('You are not an active member of this team.', 'NOT_FOUND', 404)
      );
    }

    await memberRow.deleteOne();

    notify({
      type: 'member_left',
      postId: String(post._id),
      userId: String(post.host_id),
      actorId: String(userId),
    });

    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
};

/**
 * DELETE /api/teammates/:id/members/:userId (Host removes member)
 */
export const removeMember = async (req, res, next) => {
  try {
    const { id, userId } = req.params;
    const hostId = req.user.id;

    const post = await TeamPost.findById(id);
    if (!post) {
      return next(requestError('Team request not found.', 'NOT_FOUND', 404));
    }
    if (String(post.host_id) !== String(hostId)) {
      return next(requestError('Only the host can remove members.', 'FORBIDDEN', 403));
    }
    if (String(userId) === String(hostId)) {
      return next(requestError('The host cannot be removed.', 'FORBIDDEN', 403));
    }

    const memberRow = await TeamMember.findOne({
      post_id: post._id,
      user_id: userId,
      status: 'member',
    });
    if (!memberRow) {
      return next(requestError('Member not found.', 'NOT_FOUND', 404));
    }

    await memberRow.deleteOne();

    notify({
      type: 'member_removed',
      postId: String(post._id),
      userId: String(userId),
      actorId: String(hostId),
    });

    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
};
