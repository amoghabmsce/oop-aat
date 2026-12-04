import mongoose from 'mongoose';
import User from '../models/User.js';
import TeamPost from '../models/TeamPost.js';
import SkillPost from '../models/SkillPost.js';
import { getTodayInCampusTz } from '../config/campus.js';
import { sanitizePlainText } from '../utils/profileValidation.js';

const ALLOWED_PARAMS = new Set(['q', 'type', 'kind', 'openOnly', 'cursor', 'limit']);

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatPublicPerson(u) {
  if (!u) return null;
  const id = String(u._id);
  return {
    id,
    name: sanitizePlainText(u.name || 'Campus Student'),
    username: u.username || '',
    department: sanitizePlainText(u.department || ''),
    year: u.yearOfStudy || '',
    avatar: u.avatarKey ? `/api/profiles/${id}/avatar` : u.avatarUrl || u.avatar || '',
    headline: sanitizePlainText(u.headline || ''),
  };
}

function computeTeamStatus(post, today) {
  if (post.status === 'closed') return 'closed';
  if (post.event_date && post.event_date < today) return 'expired';
  if (post.apply_by && post.apply_by < today) return 'expired';
  if ((post.member_count || 1) >= (post.team_size || 4)) return 'full';
  return 'open';
}

function parseBool(val) {
  if (val === undefined) return false;
  if (val === 'true' || val === '1') return true;
  if (val === 'false' || val === '0') return false;
  return null;
}

/**
 * GET /api/search?q=&type=all|people|posts&kind=all|skills|teams&openOnly=bool&cursor=&limit=
 */
export async function searchCampus(req, res, next) {
  try {
    for (const key of Object.keys(req.query)) {
      if (!ALLOWED_PARAMS.has(key)) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_QUERY', message: `Unknown query parameter: ${key}` },
        });
      }
    }

    const rawQ = req.query.q;
    if (typeof rawQ !== 'string') {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_QUERY', message: 'Query parameter q is required.' },
      });
    }

    const q = rawQ.trim().replace(/^@+/, '').replace(/\s+/g, ' ');
    if (q.length < 2) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_QUERY',
          message: 'Enter at least 2 characters to search.',
        },
      });
    }
    if (q.length > 50) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_QUERY',
          message: 'Search query cannot exceed 50 characters.',
        },
      });
    }

    const type = req.query.type || 'all';
    const kind = req.query.kind || 'all';
    const openOnly = parseBool(req.query.openOnly);
    const limit = req.query.limit !== undefined ? Number(req.query.limit) : 10;
    const offset = req.query.cursor !== undefined ? Number(req.query.cursor) : 0;

    if (!['all', 'people', 'posts'].includes(type)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_TYPE', message: 'type must be all, people, or posts.' },
      });
    }
    if (!['all', 'skills', 'teams'].includes(kind)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_KIND', message: 'kind must be all, skills, or teams.' },
      });
    }
    if (openOnly === null) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_OPEN_ONLY', message: 'openOnly must be a boolean.' },
      });
    }
    if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_LIMIT', message: 'limit must be an integer between 1 and 20.' },
      });
    }
    if (!Number.isInteger(offset) || offset < 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_CURSOR', message: 'Invalid pagination cursor.' },
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        data: {
          people: [],
          posts: [],
          teams: [],
          skills: [],
          hasMorePeople: false,
          hasMorePosts: false,
          nextCursor: null,
        },
      });
    }

    const qLower = q.toLowerCase();
    const escapedLower = escapeRegex(qLower);
    const escapedRaw = escapeRegex(q);
    const prefixLowerRegex = new RegExp(`^${escapedLower}`);
    const wordPrefixLowerRegex = new RegExp(`(?:^|\\s)${escapedLower}`);
    const wordPrefixRawRegex = new RegExp(`(?:^|\\s)${escapedRaw}`, 'i');
    const today = getTodayInCampusTz();

    let people = [];
    let hasMorePeople = false;
    if (type === 'all' || type === 'people') {
      const peopleDocs = await User.find({
        status: 'active',
        $or: [
          { username: prefixLowerRegex },
          { nameLower: wordPrefixLowerRegex },
          { name: wordPrefixRawRegex },
        ],
      })
        .select('name username department yearOfStudy avatarUrl avatar avatarKey headline')
        .limit(type === 'all' ? 20 : offset + limit + 10)
        .lean();

      // Rank: exact username > username prefix > name word-prefix
      peopleDocs.sort((a, b) => {
        const score = (u) => {
          if (u.username === qLower) return 3;
          if (u.username && u.username.startsWith(qLower)) return 2;
          return 1;
        };
        const diff = score(b) - score(a);
        if (diff !== 0) return diff;
        return String(a.name || '').localeCompare(String(b.name || ''));
      });

      const formatted = peopleDocs.map(formatPublicPerson);
      if (type === 'all') {
        hasMorePeople = formatted.length > 5;
        people = formatted.slice(0, 5);
      } else {
        hasMorePeople = formatted.length > offset + limit;
        people = formatted.slice(offset, offset + limit);
      }
    }

    let posts = [];
    let hasMorePosts = false;
    if (type === 'all' || type === 'posts') {
      const [skillDocs, teamDocs] = await Promise.all([
        kind === 'teams'
          ? []
          : SkillPost.find({
              ...(openOnly ? { status: 'open' } : {}),
              $or: [
                { titleLower: wordPrefixLowerRegex },
                { title: wordPrefixRawRegex },
              ],
            })
              .populate('authorId', 'name username department yearOfStudy avatarUrl avatar avatarKey headline status')
              .sort({ createdAt: -1 })
              .limit(60)
              .lean(),
        kind === 'skills'
          ? []
          : TeamPost.find({
              status: { $ne: 'draft' },
              ...(openOnly ? { status: 'open' } : {}),
              $or: [
                { titleLower: wordPrefixLowerRegex },
                { eventNameLower: wordPrefixLowerRegex },
                { title: wordPrefixRawRegex },
                { event_name: wordPrefixRawRegex },
              ],
            })
              .populate('host_id', 'name username department yearOfStudy avatarUrl avatar avatarKey headline status')
              .sort({ created_at: -1 })
              .limit(60)
              .lean(),
      ]);

      const combined = [];
      for (const sp of skillDocs) {
        if (!sp.authorId || sp.authorId.status !== 'active') continue;
        const desc = sanitizePlainText(sp.description || '');
        combined.push({
          isOpen: sp.status === 'open' ? 1 : 0,
          sortAt: new Date(sp.createdAt).getTime(),
          item: {
            kind: 'skill',
            id: String(sp._id),
            title: sanitizePlainText(sp.title),
            type: sp.type,
            category: sp.category,
            tags: Array.isArray(sp.tags) ? sp.tags.slice(0, 3) : [],
            status: sp.status,
            description: desc.length > 140 ? `${desc.slice(0, 137).trim()}...` : desc,
            author: formatPublicPerson(sp.authorId),
            createdAt: sp.createdAt,
          },
        });
      }

      for (const tp of teamDocs) {
        if (!tp.host_id || tp.host_id.status !== 'active') continue;
        const status = computeTeamStatus(tp, today);
        if (openOnly && status !== 'open') continue;
        const spotsLeft = Math.max(0, (tp.team_size || 4) - (tp.member_count || 1));
        combined.push({
          isOpen: status === 'open' ? 1 : 0,
          sortAt: new Date(tp.created_at).getTime(),
          item: {
            kind: 'team',
            id: String(tp._id),
            title: sanitizePlainText(tp.title),
            event_name: sanitizePlainText(tp.event_name),
            event_date: tp.event_date,
            status,
            spotsLeft,
            skills: Array.isArray(tp.skills) ? tp.skills.slice(0, 3) : [],
            host: formatPublicPerson(tp.host_id),
            createdAt: tp.created_at,
          },
        });
      }

      combined.sort((a, b) => {
        if (b.isOpen !== a.isOpen) return b.isOpen - a.isOpen;
        return b.sortAt - a.sortAt;
      });

      const allItems = combined.map((c) => c.item);
      if (type === 'all') {
        hasMorePosts = allItems.length > 5;
        posts = allItems.slice(0, 5);
      } else {
        hasMorePosts = allItems.length > offset + limit;
        posts = allItems.slice(offset, offset + limit);
      }
    }

    const nextCursor =
      type === 'people' && hasMorePeople
        ? String(offset + limit)
        : type === 'posts' && hasMorePosts
          ? String(offset + limit)
          : null;

    return res.json({
      success: true,
      data: {
        people,
        posts,
        teams: posts.filter((p) => p.kind === 'team'),
        skills: posts.filter((p) => p.kind === 'skill'),
        hasMorePeople,
        hasMorePosts,
        nextCursor,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/search/suggestions
 * Returns up to 6 suggested people, 4 open Skill Share posts, and 4 open Team posts.
 */
export async function getSearchSuggestions(req, res, next) {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        data: { people: [], skills: [], teams: [] },
      });
    }

    const viewerId = req.user?._id ? String(req.user._id) : null;
    const viewerDept = req.user?.department || '';
    const viewerYear = req.user?.yearOfStudy || '';
    const today = getTodayInCampusTz();

    const userFilter = { status: 'active' };
    if (viewerId && mongoose.Types.ObjectId.isValid(viewerId)) {
      userFilter._id = { $ne: new mongoose.Types.ObjectId(viewerId) };
    }

    const [rawUsers, rawSkills, rawTeams] = await Promise.all([
      User.find(userFilter)
        .select('name username department yearOfStudy avatarUrl avatar avatarKey headline createdAt')
        .limit(24)
        .lean(),
      SkillPost.find({ status: 'open' })
        .sort({ createdAt: -1 })
        .limit(4)
        .populate('authorId', 'name username department yearOfStudy avatarUrl avatar avatarKey headline')
        .lean(),
      TeamPost.find({ status: 'open' })
        .sort({ created_at: -1 })
        .limit(12)
        .populate('host_id', 'name username department yearOfStudy avatarUrl avatar avatarKey headline')
        .lean(),
    ]);

    const scoredPeople = rawUsers
      .filter((u) => !viewerId || String(u._id) !== viewerId)
      .map((u) => {
        const sameDept = Boolean(viewerDept && u.department && u.department === viewerDept);
        const sameYear = Boolean(viewerYear && u.yearOfStudy && u.yearOfStudy === viewerYear);
        const score = (sameDept ? 2 : 0) + (sameYear ? 1 : 0);
        const reason = sameDept
          ? 'Same department'
          : sameYear
            ? 'Same year'
            : 'Active on campus';
        return {
          person: { ...formatPublicPerson(u), reason },
          score,
          createdAt: u.createdAt ? new Date(u.createdAt).getTime() : 0,
        };
      })
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt;
        return String(a.person.name).localeCompare(String(b.person.name));
      })
      .slice(0, 6)
      .map((item) => item.person);

    const skills = rawSkills.map((s) => ({
      id: String(s._id),
      kind: 'skill',
      title: sanitizePlainText(s.title),
      type: s.type,
      category: sanitizePlainText(s.category),
      tags: Array.isArray(s.tags) ? s.tags.map(sanitizePlainText) : [],
      status: s.status || 'open',
      author: formatPublicPerson(s.authorId),
    }));

    const teams = rawTeams
      .filter((t) => computeTeamStatus(t, today) === 'open')
      .slice(0, 4)
      .map((t) => ({
        id: String(t._id),
        kind: 'team',
        title: sanitizePlainText(t.title),
        eventName: sanitizePlainText(t.event_name),
        category: t.category,
        status: 'open',
        memberCount: t.member_count || 1,
        teamSize: t.team_size || 4,
        applyBy: t.apply_by || '',
        host: formatPublicPerson(t.host_id),
      }));

    return res.json({
      success: true,
      data: {
        people: scoredPeople,
        skills,
        teams,
      },
    });
  } catch (err) {
    return next(err);
  }
}
