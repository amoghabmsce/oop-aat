import mongoose from 'mongoose';
import Post from '../models/Post.js';
import { sanitizePlainText } from '../utils/profileValidation.js';

const POST_TYPES = new Set(['team_request', 'skill_share']);
const QUERY_FIELDS = new Set(['type', 'limit', 'cursor', 'countOnly', 'since']);
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 20;

const requestError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(String(id));

const encodeCursor = ({ createdAt, _id }) =>
  Buffer.from(
    JSON.stringify({ createdAt: new Date(createdAt).toISOString(), id: String(_id) })
  ).toString('base64url');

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

const serializePost = (post) => ({
  id: String(post._id),
  type: post.type,
  description: sanitizePlainText(post.description),
  createdAt: post.createdAt,
  author: {
    id: String(post.authorId._id),
    name: sanitizePlainText(post.authorId.name),
    avatarUrl: post.authorId.avatarUrl || '',
    department: sanitizePlainText(post.authorId.department),
    role: post.authorId.role,
  },
});

export const listPosts = async (req, res, next) => {
  try {
    const options = getQueryOptions(req.query);
    const filter = makeFilter(options);

    if (options.countOnly) {
      const count = await Post.countDocuments(filter);
      return res.json({ success: true, data: { count } });
    }

    const posts = await Post.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(options.limit + 1)
      .populate({ path: 'authorId', select: 'name avatarUrl department role' })
      .exec();
    const hasMore = posts.length > options.limit;
    const items = posts.slice(0, options.limit).map(serializePost);
    const nextCursor =
      hasMore && items.length > 0 ? encodeCursor(posts[options.limit - 1]) : null;

    return res.json({
      success: true,
      data: {
        items,
        nextCursor,
        latestCursor: posts.length > 0 ? encodeCursor(posts[0]) : null,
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
