import mongoose from 'mongoose';
import Post from '../models/Post.js';
import TeamPost from '../models/TeamPost.js';
import SkillPost from '../models/SkillPost.js';
import TeamMember from '../models/TeamMember.js';
import { sanitizePlainText } from '../utils/profileValidation.js';

const POST_TYPES = new Set(['team_request', 'skill_share']);
const QUERY_FIELDS = new Set(['type', 'limit', 'cursor', 'countOnly', 'since', 'department']);
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 20;

const requestError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(String(id));

const encodeCursor = ({ createdAt, _id }) => {
  const dateObj = createdAt ? new Date(createdAt) : new Date();
  const safeIso = Number.isFinite(dateObj.getTime()) ? dateObj.toISOString() : new Date().toISOString();
  return Buffer.from(
    JSON.stringify({ createdAt: safeIso, id: String(_id) })
  ).toString('base64url');
};

const decodeCursor = (value) => {
  try {
    const cursor = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    const date = new Date(cursor.createdAt);
    if (
      !cursor ||
      typeof cursor !== 'object' ||
      !Number.isFinite(date.getTime()) ||
      !isValidObjectId(cursor.id)
    ) {
      throw new Error('Invalid cursor.');
    }
    return { createdAt: date, id: new mongoose.Types.ObjectId(cursor.id) };
  } catch {
    throw requestError('Cursor is invalid.');
  }
};

const parseSince = (value) => {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw requestError('Since must be a valid timestamp.');
  }
  return date;
};

const getQueryOptions = (query) => {
  const keys = Object.keys(query);
  if (keys.some((key) => !QUERY_FIELDS.has(key))) {
    throw requestError('Unsupported feed query parameter.');
  }

  const type = query.type;
  if (type !== undefined && !POST_TYPES.has(type)) {
    throw requestError('Type must be team_request or skill_share.');
  }

  let limit = DEFAULT_LIMIT;
  if (query.limit !== undefined) {
    if (!/^\d+$/.test(query.limit) || Number(query.limit) < 1) {
      throw requestError('Limit must be a positive integer.');
    }
    limit = Math.min(Number(query.limit), MAX_LIMIT);
  }

  const countOnly = query.countOnly === 'true';
  if (query.countOnly !== undefined && !['true', 'false'].includes(query.countOnly)) {
    throw requestError('countOnly must be true or false.');
  }
  if (query.cursor !== undefined && query.since !== undefined) {
    throw requestError('Use either cursor or since, not both.');
  }
  if (query.cursor !== undefined && typeof query.cursor !== 'string') {
    throw requestError('Cursor is invalid.');
  }
  if (query.since !== undefined && typeof query.since !== 'string') {
    throw requestError('Since must be a valid timestamp.');
  }
  if (countOnly && query.cursor === undefined && query.since === undefined) {
    throw requestError('Count-only mode requires a cursor or since timestamp.');
  }
  if (!countOnly && query.since !== undefined) {
    throw requestError('Since is only supported in count-only mode.');
  }

  return {
    type,
    department: query.department,
    limit,
    countOnly,
    cursor: query.cursor ? decodeCursor(query.cursor) : null,
    since: query.since ? parseSince(query.since) : null,
  };
};

const makeFilter = ({ type, cursor, since, countOnly }) => {
  const filter = {};
  if (type) filter.type = type;

  if (cursor) {
    filter.$or = countOnly
      ? [
          { createdAt: { $gt: cursor.createdAt } },
          { createdAt: cursor.createdAt, _id: { $gt: cursor.id } },
        ]
      : [
          { createdAt: { $lt: cursor.createdAt } },
          { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
        ];
  } else if (since) {
    filter.createdAt = { $gt: since };
  }

  return filter;
};

const serializePost = (post) => {
  if (post.type === 'team_request' && post.event_name) {
    return {
      id: String(post._id),
      type: 'team_request',
      title: sanitizePlainText(post.title || ''),
      description: sanitizePlainText(post.description || ''),
      createdAt: post.createdAt || post.created_at ? new Date(post.createdAt || post.created_at).toISOString() : new Date().toISOString(),
      eventName: sanitizePlainText(post.event_name || ''),
      eventDate: post.event_date || '',
      location: post.event_location || '',
      teamSize: post.team_size || null,
      memberCount: post.memberCount || 1,
      applyBy: post.apply_by || '',
      tags: Array.isArray(post.roles) ? post.roles : post.tags || [],
      status: post.status || 'open',
      author: {
        id: String(post.host_id?._id || post.host_id || ''),
        name: sanitizePlainText(post.host_id?.name || 'Campus Student'),
        avatarUrl: post.host_id?.avatarUrl || '',
        department: sanitizePlainText(post.host_id?.department || 'Engineering'),
        role: post.host_id?.role || 'student',
        yearOfStudy: post.host_id?.yearOfStudy || '',
      },
    };
  }

  if (post.type === 'skill_share' && post.category) {
    return {
      id: String(post._id),
      type: 'skill_share',
      title: sanitizePlainText(post.title || ''),
      description: sanitizePlainText(post.description || ''),
      createdAt: post.createdAt || post.created_at ? new Date(post.createdAt || post.created_at).toISOString() : new Date().toISOString(),
      skillType: post.skillType || (post.type === 'teach' || post.type === 'skill_share' ? 'teach' : 'learn'),
      category: post.category || 'Programming',
      tags: Array.isArray(post.tags) ? post.tags : [],
      duration: '45 min sessions',
      status: post.status || 'open',
      author: {
        id: String(post.authorId?._id || post.authorId || ''),
        name: sanitizePlainText(post.authorId?.name || 'Campus Peer'),
        avatarUrl: post.authorId?.avatarUrl || '',
        department: sanitizePlainText(post.authorId?.department || 'Engineering'),
        role: post.authorId?.role || 'student',
        yearOfStudy: post.authorId?.yearOfStudy || '',
      },
    };
  }

  return {
    id: String(post._id),
    type: post.type,
    title: sanitizePlainText(post.title || ''),
    description: sanitizePlainText(post.description),
    createdAt: post.createdAt,
    tags: Array.isArray(post.tags) ? post.tags : [],
    author: {
      id: String(post.authorId?._id || post.authorId || ''),
      name: sanitizePlainText(post.authorId?.name || 'Campus Member'),
      avatarUrl: post.authorId?.avatarUrl || '',
      department: sanitizePlainText(post.authorId?.department || ''),
      role: post.authorId?.role || 'student',
      yearOfStudy: post.authorId?.yearOfStudy || '',
    },
  };
};

export const listPosts = async (req, res, next) => {
  try {
    const options = getQueryOptions(req.query);
    const filter = makeFilter(options);

    if (options.countOnly) {
      let count = await Post.countDocuments(filter);
      if (!options.type || options.type === 'team_request') {
        count += await TeamPost.countDocuments({
          status: { $in: ['open', 'full'] },
          ...(options.since ? { createdAt: { $gt: options.since } } : {}),
        });
      }
      if (!options.type || options.type === 'skill_share') {
        count += await SkillPost.countDocuments({
          status: 'open',
          ...(options.since ? { createdAt: { $gt: options.since } } : {}),
        });
      }
      return res.json({ success: true, data: { count } });
    }

    const legacyPosts = await Post.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(options.limit + 1)
      .populate({ path: 'authorId', select: 'name avatarUrl department role yearOfStudy' })
      .lean();

    let teamPosts = [];
    if (!options.type || options.type === 'team_request') {
      const tpQuery = { status: { $in: ['open', 'full', 'closed'] } };
      if (options.cursor) {
        tpQuery.$or = [
          { createdAt: { $lt: options.cursor.createdAt } },
          { createdAt: options.cursor.createdAt, _id: { $lt: options.cursor.id } },
        ];
      }
      teamPosts = await TeamPost.find(tpQuery)
        .sort({ createdAt: -1, _id: -1 })
        .limit(options.limit + 1)
        .populate({ path: 'host_id', select: 'name avatarUrl department role yearOfStudy' })
        .lean();
    }

    let skillPosts = [];
    if (!options.type || options.type === 'skill_share') {
      const spQuery = { status: { $in: ['open', 'closed'] } };
      if (options.cursor) {
        spQuery.$or = [
          { createdAt: { $lt: options.cursor.createdAt } },
          { createdAt: options.cursor.createdAt, _id: { $lt: options.cursor.id } },
        ];
      }
      skillPosts = await SkillPost.find(spQuery)
        .sort({ createdAt: -1, _id: -1 })
        .limit(options.limit + 1)
        .populate({ path: 'authorId', select: 'name avatarUrl department role yearOfStudy' })
        .lean();
    }

    const tpIds = teamPosts.map((t) => t._id);
    const memberCounts = await TeamMember.aggregate([
      { $match: { post_id: { $in: tpIds }, status: 'admitted' } },
      { $group: { _id: '$post_id', count: { $sum: 1 } } },
    ]);
    const memberCountMap = new Map();
    for (const m of memberCounts) {
      memberCountMap.set(String(m._id), m.count + 1);
    }

    const allFormatted = [
      ...legacyPosts.map(serializePost),
      ...teamPosts.map((tp) =>
        serializePost({
          ...tp,
          type: 'team_request',
          memberCount: memberCountMap.get(String(tp._id)) || 1,
        })
      ),
      ...skillPosts.map((sp) =>
        serializePost({
          ...sp,
          type: 'skill_share',
          skillType: sp.type,
        })
      ),
    ];

    let filtered = allFormatted;
    if (options.department && options.department !== 'All Depts') {
      filtered = filtered.filter(
        (p) => p.author?.department?.toLowerCase() === options.department.toLowerCase()
      );
    }

    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const hasMore = filtered.length > options.limit;
    const items = filtered.slice(0, options.limit);
    const nextCursor =
      hasMore && items.length > 0
        ? encodeCursor({
            createdAt: items[items.length - 1].createdAt,
            _id: items[items.length - 1].id,
          })
        : null;

    return res.json({
      success: true,
      data: {
        items,
        nextCursor,
        latestCursor:
          items.length > 0
            ? encodeCursor({ createdAt: items[0].createdAt, _id: items[0].id })
            : null,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const createPost = async (req, res, next) => {
  try {
    const { type, description } = req.body || {};
    if (!POST_TYPES.has(type)) {
      return res.status(400).json({
        success: false,
        error: { code: 'POST_TYPE_INVALID', message: 'Choose a supported post type.' },
      });
    }
    if (typeof description !== 'string') {
      return res.status(400).json({
        success: false,
        error: {
          code: 'POST_DESCRIPTION_INVALID',
          message: 'Post description must be text.',
        },
      });
    }
    const plainDescription = sanitizePlainText(description);
    if (!plainDescription || plainDescription.length > 1000) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'POST_DESCRIPTION_INVALID',
          message: 'Post description must contain 1 to 1000 characters.',
        },
      });
    }

    const post = await Post.create({
      type,
      description: plainDescription,
      authorId: req.user.id,
    });
    await post.populate({ path: 'authorId', select: 'name avatarUrl department role' });

    return res.status(201).json({
      success: true,
      data: { item: serializePost(post) },
    });
  } catch (error) {
    return next(error);
  }
};

export const deletePost = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.postId)) {
      return res.status(404).json({
        success: false,
        error: { code: 'POST_NOT_FOUND', message: 'Post not found.' },
      });
    }

    const post = await Post.findById(req.params.postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        error: { code: 'POST_NOT_FOUND', message: 'Post not found.' },
      });
    }
    if (String(post.authorId) !== String(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { code: 'POST_DELETE_FORBIDDEN', message: 'You cannot delete this post.' },
      });
    }

    await post.deleteOne();
    return res.json({ success: true, data: { id: String(post._id) } });
  } catch (error) {
    return next(error);
  }
};

export { decodeCursor, encodeCursor, getQueryOptions, makeFilter };
