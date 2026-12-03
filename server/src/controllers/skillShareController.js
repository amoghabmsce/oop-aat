import mongoose from 'mongoose';
import SkillPost, { SKILL_CATEGORIES } from '../models/SkillPost.js';
import SkillRequest from '../models/SkillRequest.js';
import SkillSession from '../models/SkillSession.js';
import User from '../models/User.js';
import { notify } from '../utils/notifications.js';
import { cascadeSkillPostDelete } from '../services/retention/cascades.js';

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
    // If transactions not supported on standalone MongoDB, run without transaction
    if (
      err.message?.includes('Transactions are not supported') ||
      err.message?.includes('replica set')
    ) {
      return await fn(null);
    }
    throw err;
  } finally {
    if (session) {
      session.endSession();
    }
  }
};

/**
 * Format person projection: strictly id, name, department, year, avatar (never email or phone)
 */
export function sanitizePerson(userDoc) {
  if (!userDoc) return null;
  return {
    id: userDoc._id ? userDoc._id.toString() : userDoc.id,
    name: userDoc.name || '',
    username: userDoc.username || '',
    department: userDoc.department || '',
    year: userDoc.yearOfStudy || (userDoc.gradYear ? String(userDoc.gradYear) : ''),
    avatar: userDoc.avatarUrl || userDoc.avatar || '',
  };
}

/**
 * GET /api/skills/posts
 * Explore list: open first, closed last, newest first, max 50.
 * Computes viewerState: "author" | "none" | "pending" | "confirmed" | "declined"
 * Computes limitReached for current user.
 */
export async function listSkillPosts(req, res, next) {
  try {
    const userId = req.user.id;
    const { q, category, type } = req.query;

    const allowedParams = new Set(['q', 'category', 'type']);
    for (const key of Object.keys(req.query)) {
      if (!allowedParams.has(key)) {
        return next(requestError(`Unknown parameter: ${key}`, 'INVALID_QUERY', 400));
      }
    }

    const filter = {};

    if (category) {
      if (!SKILL_CATEGORIES.includes(category)) {
        return next(requestError('Invalid category filter', 'INVALID_CATEGORY', 400));
      }
      filter.category = category;
    }

    if (type) {
      if (!['teach', 'learn'].includes(type)) {
        return next(requestError('Type must be teach or learn', 'INVALID_TYPE', 400));
      }
      filter.type = type;
    }

    if (q && q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');

      const matchingUsers = await User.find({ name: regex }).select('_id');
      const authorIds = matchingUsers.map((u) => u._id);

      filter.$or = [
        { title: regex },
        { description: regex },
        { category: regex },
        { tags: regex },
        { authorId: { $in: authorIds } },
      ];
    }

    // 1. Fetch posts
    const posts = await SkillPost.find(filter)
      .sort({ status: 1, createdAt: -1 })
      .limit(50)
      .populate('authorId', 'name department yearOfStudy gradYear avatarUrl avatar');

    const postIds = posts.map((p) => p._id);

    // 2. Compute viewer requests for these posts
    const userRequests = await SkillRequest.find({
      postId: { $in: postIds },
      fromId: userId,
    });

    const requestMap = new Map();
    for (const r of userRequests) {
      requestMap.set(r.postId.toString(), r.status);
    }

    // 3. For posts authored by current user, count requests
    const authorPostIds = posts
      .filter((p) => p.authorId?._id?.toString() === userId)
      .map((p) => p._id);

    const requestCounts = await SkillRequest.aggregate([
      { $match: { postId: { $in: authorPostIds } } },
      { $group: { _id: '$postId', count: { $sum: 1 } } },
    ]);

    const countMap = new Map();
    for (const item of requestCounts) {
      countMap.set(item._id.toString(), item.count);
    }

    // 4. Pending request count of viewer
    const userPendingCount = await SkillRequest.countDocuments({
      fromId: userId,
      status: 'pending',
    });
    const limitReached = userPendingCount >= 5;

    const sanitizedPosts = posts.map((post) => {
      const postIdStr = post._id.toString();
      const isAuthor = post.authorId?._id?.toString() === userId;

      let viewerState = 'none';
      if (isAuthor) {
        viewerState = 'author';
      } else if (requestMap.has(postIdStr)) {
        viewerState = requestMap.get(postIdStr); // pending | confirmed | declined
      }

      return {
        id: postIdStr,
        type: post.type,
        title: post.title,
        category: post.category,
        tags: post.tags,
        description: post.description,
        availability: post.availability,
        status: post.status,
        createdAt: post.createdAt,
        author: sanitizePerson(post.authorId),
        viewerState,
        requestCount: isAuthor ? countMap.get(postIdStr) || 0 : undefined,
      };
    });

    return res.json({
      success: true,
      data: {
        posts: sanitizedPosts,
        limitReached,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/skills/posts/:id
 */
export async function getSkillPost(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(requestError('Invalid post id', 'NOT_FOUND', 404));
    }

    const post = await SkillPost.findById(id).populate(
      'authorId',
      'name department yearOfStudy gradYear avatarUrl avatar'
    );

    if (!post) {
      return next(requestError('Post not found', 'NOT_FOUND', 404));
    }

    const isAuthor = post.authorId?._id?.toString() === userId;
    let viewerState = 'none';
    if (isAuthor) {
      viewerState = 'author';
    } else {
      const userReq = await SkillRequest.findOne({ postId: post._id, fromId: userId });
      if (userReq) viewerState = userReq.status;
    }

    let requestCount = undefined;
    if (isAuthor) {
      requestCount = await SkillRequest.countDocuments({ postId: post._id });
    }

    return res.json({
      success: true,
      data: {
        post: {
          id: post._id.toString(),
          type: post.type,
          title: post.title,
          category: post.category,
          tags: post.tags,
          description: post.description,
          availability: post.availability,
          status: post.status,
          createdAt: post.createdAt,
          author: sanitizePerson(post.authorId),
          viewerState,
          requestCount,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/skills/posts
 * Create post: type ('teach'|'learn'), title max 80, category enum,
 * tags up to 5 each max 24, description max 500, availability max 100.
 */
export async function createSkillPost(req, res, next) {
  try {
    const authorId = req.user.id;
    const { type, title, category, tags, description, availability, ...extra } = req.body;

    if (Object.keys(extra).length > 0) {
      return next(requestError('Unknown fields in payload', 'UNKNOWN_FIELDS', 400));
    }

    if (!type || !['teach', 'learn'].includes(type)) {
      return next(requestError('Type must be teach or learn', 'INVALID_TYPE', 400));
    }

    if (
      !title ||
      typeof title !== 'string' ||
      !title.trim() ||
      title.trim().length > 80
    ) {
      return next(requestError('Title is required (max 80 chars)', 'INVALID_TITLE', 400));
    }

    if (!category || !SKILL_CATEGORIES.includes(category)) {
      return next(requestError('Valid category is required', 'INVALID_CATEGORY', 400));
    }

    if (
      !description ||
      typeof description !== 'string' ||
      !description.trim() ||
      description.trim().length > 500
    ) {
      return next(
        requestError(
          'Description is required (max 500 chars)',
          'INVALID_DESCRIPTION',
          400
        )
      );
    }

    if (
      availability &&
      (typeof availability !== 'string' || availability.trim().length > 100)
    ) {
      return next(
        requestError('Availability cannot exceed 100 chars', 'INVALID_AVAILABILITY', 400)
      );
    }

    let cleanTags = [];
    if (tags !== undefined) {
      if (!Array.isArray(tags)) {
        return next(requestError('Tags must be an array', 'INVALID_TAGS', 400));
      }
      if (tags.length > 5) {
        return next(requestError('At most 5 tags allowed', 'INVALID_TAGS', 400));
      }
      const seen = new Set();
      for (const t of tags) {
        if (typeof t !== 'string' || !t.trim() || t.trim().length > 24) {
          return next(
            requestError('Each tag must be 1-24 characters', 'INVALID_TAGS', 400)
          );
        }
        const lower = t.trim().toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          cleanTags.push(t.trim());
        }
      }
    }

    const post = await SkillPost.create({
      authorId,
      type,
      title: title.trim(),
      category,
      tags: cleanTags,
      description: description.trim(),
      availability: availability?.trim() || '',
      status: 'open',
    });

    const populated = await SkillPost.findById(post._id).populate(
      'authorId',
      'name department yearOfStudy gradYear avatarUrl avatar'
    );

    return res.status(201).json({
      success: true,
      data: {
        post: {
          id: populated._id.toString(),
          type: populated.type,
          title: populated.title,
          category: populated.category,
          tags: populated.tags,
          description: populated.description,
          availability: populated.availability,
          status: populated.status,
          createdAt: populated.createdAt,
          author: sanitizePerson(populated.authorId),
          viewerState: 'author',
          requestCount: 0,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/skills/posts/:id/close
 */
export async function closeSkillPost(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(requestError('Post not found', 'NOT_FOUND', 404));
    }

    const post = await SkillPost.findById(id);
    if (!post) {
      return next(requestError('Post not found', 'NOT_FOUND', 404));
    }

    if (post.authorId.toString() !== userId) {
      return next(requestError('Only author can close post', 'FORBIDDEN', 403));
    }

    post.status = 'closed';
    await post.save();

    return res.json({
      success: true,
      data: {
        post: {
          id: post._id.toString(),
          status: post.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/skills/posts/:id/reopen
 */
export async function reopenSkillPost(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(requestError('Post not found', 'NOT_FOUND', 404));
    }

    const post = await SkillPost.findById(id);
    if (!post) {
      return next(requestError('Post not found', 'NOT_FOUND', 404));
    }

    if (post.authorId.toString() !== userId) {
      return next(requestError('Only author can reopen post', 'FORBIDDEN', 403));
    }

    post.status = 'open';
    await post.save();

    return res.json({
      success: true,
      data: {
        post: {
          id: post._id.toString(),
          status: post.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/skills/posts/:id
 * Cancels pending requests; confirmed connections persist with postId null.
 */
export async function deleteSkillPost(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(requestError('Post not found', 'NOT_FOUND', 404));
    }

    const post = await SkillPost.findById(id);
    if (!post) {
      return next(requestError('Post not found', 'NOT_FOUND', 404));
    }

    if (post.authorId.toString() !== userId) {
      return next(requestError('Only author can delete post', 'FORBIDDEN', 403));
    }

    await runInTransaction(async (session) => {
      const opts = session ? { session } : {};

      // Cancel pending requests for this post
      await SkillRequest.updateMany(
        { postId: post._id, status: 'pending' },
        { $set: { status: 'cancelled' } },
        opts
      );

      // Detach confirmed/declined requests (ON DELETE SET NULL)
      await SkillRequest.updateMany(
        { postId: post._id },
        { $set: { postId: null } },
        opts
      );

      await cascadeSkillPostDelete(post._id, session);
      await SkillPost.findByIdAndDelete(post._id, opts);
    });

    return res.json({
      success: true,
      message: 'Post deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/skills/requests
 */
export async function createSkillRequest(req, res, next) {
  try {
    const fromId = req.user.id;
    const { postId, message, ...extra } = req.body;

    if (Object.keys(extra).length > 0) {
      return next(requestError('Unknown fields in payload', 'UNKNOWN_FIELDS', 400));
    }

    if (!postId || !isValidObjectId(postId)) {
      return next(requestError('Valid postId is required', 'INVALID_POST', 400));
    }

    if (message && (typeof message !== 'string' || message.trim().length > 100)) {
      return next(
        requestError('Message cannot exceed 100 chars', 'INVALID_MESSAGE', 400)
      );
    }

    const post = await SkillPost.findById(postId);
    if (!post) {
      return next(requestError('Post not found', 'NOT_FOUND', 404));
    }

    if (post.status === 'closed') {
      return next(
        requestError('Cannot request connection on a closed post', 'CLOSED', 400)
      );
    }

    if (post.authorId.toString() === fromId) {
      return next(
        requestError('Cannot request connection on your own post', 'FORBIDDEN', 403)
      );
    }

    // Check duplicate request
    const existing = await SkillRequest.findOne({ postId: post._id, fromId });
    if (existing) {
      return next(
        requestError('You already requested a connection for this post', 'DUPLICATE', 409)
      );
    }

    // Check 5 pending limit
    const pendingCount = await SkillRequest.countDocuments({ fromId, status: 'pending' });
    if (pendingCount >= 5) {
      return next(
        requestError('You have reached the limit of 5 pending requests', 'LIMIT', 429)
      );
    }

    const request = await SkillRequest.create({
      postId: post._id,
      postTitle: post.title,
      fromId,
      toId: post.authorId,
      message: message?.trim() || '',
      status: 'pending',
    });

    notify({
      type: 'request_received',
      postId: post._id,
      userId: post.authorId,
      actorId: fromId,
      metadata: { requestId: request._id, postTitle: post.title },
    });

    const populated = await SkillRequest.findById(request._id)
      .populate('fromId', 'name department yearOfStudy gradYear avatarUrl avatar')
      .populate('toId', 'name department yearOfStudy gradYear avatarUrl avatar');

    return res.status(201).json({
      success: true,
      data: {
        request: {
          id: populated._id.toString(),
          postId: populated.postId?.toString() || null,
          postTitle: populated.postTitle,
          from: sanitizePerson(populated.fromId),
          to: sanitizePerson(populated.toId),
          message: populated.message,
          status: populated.status,
          createdAt: populated.createdAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/skills/requests
 */
export async function listSkillRequests(req, res, next) {
  try {
    const userId = req.user.id;

    const [incoming, outgoing] = await Promise.all([
      SkillRequest.find({ toId: userId })
        .sort({ createdAt: -1 })
        .populate('fromId', 'name department yearOfStudy gradYear avatarUrl avatar')
        .populate('toId', 'name department yearOfStudy gradYear avatarUrl avatar'),
      SkillRequest.find({ fromId: userId })
        .sort({ createdAt: -1 })
        .populate('fromId', 'name department yearOfStudy gradYear avatarUrl avatar')
        .populate('toId', 'name department yearOfStudy gradYear avatarUrl avatar'),
    ]);

    // Gather request ids to populate attached sessions if any
    const allReqIds = [...incoming, ...outgoing].map((r) => r._id);
    const sessions = await SkillSession.find({ requestId: { $in: allReqIds } });
    const sessionMap = new Map();
    for (const s of sessions) {
      sessionMap.set(s.requestId.toString(), {
        id: s._id.toString(),
        title: s.title,
        startAt: s.startAt,
        endAt: s.endAt,
        place: s.place,
        notes: s.notes,
        status: s.status,
        isCompleted: s.completed,
      });
    }

    const formatReq = (r) => ({
      id: r._id.toString(),
      postId: r.postId ? r.postId.toString() : null,
      postTitle: r.postTitle,
      from: sanitizePerson(r.fromId),
      to: sanitizePerson(r.toId),
      message: r.message,
      status: r.status,
      session: sessionMap.get(r._id.toString()) || null,
      createdAt: r.createdAt,
    });

    return res.json({
      success: true,
      data: {
        incoming: incoming.map(formatReq),
        outgoing: outgoing.map(formatReq),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/skills/requests/pending-count
 */
export async function getPendingRequestCount(req, res, next) {
  try {
    const userId = req.user.id;
    const pendingCount = await SkillRequest.countDocuments({
      toId: userId,
      status: 'pending',
    });

    return res.json({
      success: true,
      data: { pendingCount },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/skills/requests/:id/confirm
 */
export async function confirmSkillRequest(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(requestError('Request not found', 'NOT_FOUND', 404));
    }

    const request = await SkillRequest.findById(id);
    if (!request) {
      return next(requestError('Request not found', 'NOT_FOUND', 404));
    }

    if (request.toId.toString() !== userId) {
      return next(requestError('Only recipient can confirm request', 'FORBIDDEN', 403));
    }

    if (request.status !== 'pending') {
      return next(
        requestError('Can only confirm pending requests', 'INVALID_STATUS', 400)
      );
    }

    request.status = 'confirmed';
    await request.save();

    notify({
      type: 'request_confirmed',
      postId: request.postId,
      userId: request.fromId,
      actorId: userId,
      metadata: { requestId: request._id },
    });

    return res.json({
      success: true,
      data: {
        request: {
          id: request._id.toString(),
          status: request.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/skills/requests/:id/decline
 */
export async function declineSkillRequest(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(requestError('Request not found', 'NOT_FOUND', 404));
    }

    const request = await SkillRequest.findById(id);
    if (!request) {
      return next(requestError('Request not found', 'NOT_FOUND', 404));
    }

    if (request.toId.toString() !== userId) {
      return next(requestError('Only recipient can decline request', 'FORBIDDEN', 403));
    }

    if (request.status !== 'pending') {
      return next(
        requestError('Can only decline pending requests', 'INVALID_STATUS', 400)
      );
    }

    request.status = 'declined';
    await request.save();

    notify({
      type: 'request_declined',
      postId: request.postId,
      userId: request.fromId,
      actorId: userId,
      metadata: { requestId: request._id },
    });

    return res.json({
      success: true,
      data: {
        request: {
          id: request._id.toString(),
          status: request.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/skills/requests/:id/cancel
 * Sender cancels pending request.
 */
export async function cancelSkillRequest(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(requestError('Request not found', 'NOT_FOUND', 404));
    }

    const request = await SkillRequest.findById(id);
    if (!request) {
      return next(requestError('Request not found', 'NOT_FOUND', 404));
    }

    if (request.fromId.toString() !== userId) {
      return next(
        requestError('Only sender can cancel pending request', 'FORBIDDEN', 403)
      );
    }

    if (request.status !== 'pending') {
      return next(
        requestError('Can only cancel pending requests', 'INVALID_STATUS', 400)
      );
    }

    request.status = 'cancelled';
    await request.save();

    notify({
      type: 'request_cancelled',
      postId: request.postId,
      userId: request.toId,
      actorId: userId,
      metadata: { requestId: request._id },
    });

    return res.json({
      success: true,
      data: {
        request: {
          id: request._id.toString(),
          status: request.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/skills/requests/:id/cancel-connection
 * Either party cancels confirmed connection; cascades to session in transaction.
 */
export async function cancelSkillConnection(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(requestError('Request not found', 'NOT_FOUND', 404));
    }

    const request = await SkillRequest.findById(id);
    if (!request) {
      return next(requestError('Request not found', 'NOT_FOUND', 404));
    }

    const isParticipant =
      request.fromId.toString() === userId || request.toId.toString() === userId;
    if (!isParticipant) {
      return next(
        requestError('Not authorized to cancel this connection', 'FORBIDDEN', 403)
      );
    }

    if (request.status !== 'confirmed') {
      return next(
        requestError(
          'Only confirmed connections can be cancelled here',
          'INVALID_STATUS',
          400
        )
      );
    }

    await runInTransaction(async (session) => {
      const opts = session ? { session } : {};

      request.status = 'cancelled';
      await request.save(opts);

      await SkillSession.updateMany(
        { requestId: request._id, status: 'upcoming' },
        { $set: { status: 'cancelled' } },
        opts
      );
    });

    const partnerId =
      request.fromId.toString() === userId ? request.toId : request.fromId;
    notify({
      type: 'connection_cancelled',
      postId: request.postId,
      userId: partnerId,
      actorId: userId,
      metadata: { requestId: request._id },
    });

    return res.json({
      success: true,
      data: {
        request: {
          id: request._id.toString(),
          status: request.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/skills/sessions
 */
export async function createSkillSession(req, res, next) {
  try {
    const userId = req.user.id;
    const { requestId, title, startAt, endAt, place, notes, ...extra } = req.body;

    if (Object.keys(extra).length > 0) {
      return next(requestError('Unknown fields in payload', 'UNKNOWN_FIELDS', 400));
    }

    if (!requestId || !isValidObjectId(requestId)) {
      return next(requestError('Valid requestId is required', 'INVALID_REQUEST', 400));
    }

    const request = await SkillRequest.findById(requestId);
    if (!request || request.status !== 'confirmed') {
      return next(
        requestError(
          'Session can only be scheduled for a confirmed connection',
          'INVALID_REQUEST',
          400
        )
      );
    }

    const isParticipant =
      request.fromId.toString() === userId || request.toId.toString() === userId;
    if (!isParticipant) {
      return next(
        requestError('You are not a participant in this connection', 'FORBIDDEN', 403)
      );
    }

    const existing = await SkillSession.findOne({ requestId: request._id });
    if (existing) {
      return next(
        requestError('A session already exists for this connection', 'DUPLICATE', 409)
      );
    }

    if (
      !title ||
      typeof title !== 'string' ||
      !title.trim() ||
      title.trim().length > 60
    ) {
      return next(
        requestError('Session title is required (max 60 chars)', 'INVALID_TITLE', 400)
      );
    }

    if (
      !place ||
      typeof place !== 'string' ||
      !place.trim() ||
      place.trim().length > 80
    ) {
      return next(requestError('Place is required (max 80 chars)', 'INVALID_PLACE', 400));
    }

    if (notes && (typeof notes !== 'string' || notes.trim().length > 200)) {
      return next(requestError('Notes cannot exceed 200 chars', 'INVALID_NOTES', 400));
    }

    const start = new Date(startAt);
    const end = new Date(endAt);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return next(
        requestError('Valid startAt and endAt dates required', 'INVALID_TIME', 400)
      );
    }

    const now = new Date();
    if (start <= now) {
      return next(
        requestError('Session start must be in the future', 'INVALID_TIME', 400)
      );
    }

    if (end <= start) {
      return next(requestError('Session end must be after start', 'INVALID_TIME', 400));
    }

    // Non-blocking conflict check
    const participantRequests = await SkillRequest.find({
      $or: [{ fromId: userId }, { toId: userId }],
      status: 'confirmed',
    }).select('_id');
    const reqIds = participantRequests.map((r) => r._id);

    const overlapping = await SkillSession.findOne({
      requestId: { $in: reqIds },
      status: 'upcoming',
      startAt: { $lt: end },
      endAt: { $gt: start },
    });

    const session = await SkillSession.create({
      requestId: request._id,
      title: title.trim(),
      startAt: start,
      endAt: end,
      place: place.trim(),
      notes: notes?.trim() || '',
      status: 'upcoming',
      createdBy: userId,
    });

    const partnerId =
      request.fromId.toString() === userId ? request.toId : request.fromId;
    notify({
      type: 'session_set_up',
      postId: request.postId,
      userId: partnerId,
      actorId: userId,
      metadata: { sessionId: session._id, requestId: request._id },
    });

    return res.status(201).json({
      success: true,
      data: {
        session: {
          id: session._id.toString(),
          requestId: session.requestId.toString(),
          title: session.title,
          startAt: session.startAt,
          endAt: session.endAt,
          place: session.place,
          notes: session.notes,
          status: session.status,
          isCompleted: session.completed,
        },
        conflict: Boolean(overlapping),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/skills/sessions/:id/cancel
 */
export async function cancelSkillSession(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return next(requestError('Session not found', 'NOT_FOUND', 404));
    }

    const session = await SkillSession.findById(id).populate('requestId');
    if (!session) {
      return next(requestError('Session not found', 'NOT_FOUND', 404));
    }

    const request = session.requestId;
    const isParticipant =
      request &&
      (request.fromId.toString() === userId || request.toId.toString() === userId);

    if (!isParticipant) {
      return next(requestError('Only session participants can cancel', 'FORBIDDEN', 403));
    }

    session.status = 'cancelled';
    await session.save();

    const partnerId =
      request.fromId.toString() === userId ? request.toId : request.fromId;
    notify({
      type: 'session_cancelled',
      postId: request.postId,
      userId: partnerId,
      actorId: userId,
      metadata: { sessionId: session._id, requestId: request._id },
    });

    return res.json({
      success: true,
      data: {
        session: {
          id: session._id.toString(),
          status: session.status,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/skills/sessions/upcoming
 */
export async function getUpcomingSkillSessions(req, res, next) {
  try {
    const userId = req.user.id;
    const now = new Date();

    const confirmedRequests = await SkillRequest.find({
      $or: [{ fromId: userId }, { toId: userId }],
      status: 'confirmed',
    })
      .populate('fromId', 'name department yearOfStudy gradYear avatarUrl avatar')
      .populate('toId', 'name department yearOfStudy gradYear avatarUrl avatar');

    const requestMap = new Map();
    for (const r of confirmedRequests) {
      requestMap.set(r._id.toString(), r);
    }

    const reqIds = Array.from(requestMap.keys());
    const sessions = await SkillSession.find({
      requestId: { $in: reqIds },
      status: 'upcoming',
      startAt: { $gt: now },
    }).sort({ startAt: 1 });

    const formattedSessions = sessions.map((s) => {
      const r = requestMap.get(s.requestId.toString());
      const partner = r
        ? r.fromId._id.toString() === userId
          ? sanitizePerson(r.toId)
          : sanitizePerson(r.fromId)
        : null;

      return {
        id: s._id.toString(),
        requestId: s.requestId.toString(),
        title: s.title,
        startAt: s.startAt,
        endAt: s.endAt,
        place: s.place,
        notes: s.notes,
        status: s.status,
        isCompleted: s.completed,
        partner,
      };
    });

    return res.json({
      success: true,
      data: { sessions: formattedSessions },
    });
  } catch (error) {
    next(error);
  }
}
