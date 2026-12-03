import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import { formatNotificationItem } from '../utils/notifications.js';

const VALID_FILTERS = new Set(['all', 'unread', 'important']);

async function getUnreadCountsForUser(userId) {
  if (mongoose.connection.readyState !== 1) {
    return { count: 0, importantCount: 0 };
  }
  const [count, importantCount] = await Promise.all([
    Notification.countDocuments({ user_id: userId, read_at: null }),
    Notification.countDocuments({
      user_id: userId,
      read_at: null,
      priority: 'important',
    }),
  ]);
  return { count, importantCount };
}

/**
 * GET /api/notifications?limit=10&cursor=&filter=all|unread|important
 */
export async function listNotifications(req, res, next) {
  try {
    const userId = req.user.id;

    let limit = 10;
    if (req.query.limit !== undefined) {
      const parsed = Number(req.query.limit);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 20) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_LIMIT',
            message: 'Limit must be an integer between 1 and 20.',
          },
        });
      }
      limit = parsed;
    }

    const filter =
      req.query.filter !== undefined ? String(req.query.filter).trim() : 'all';
    if (!VALID_FILTERS.has(filter)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_FILTER',
          message: 'Filter must be one of: all, unread, important.',
        },
      });
    }

    let cursorClause = null;
    if (req.query.cursor) {
      try {
        const decoded = JSON.parse(
          Buffer.from(String(req.query.cursor), 'base64url').toString('utf8')
        );
        const beforeDate = new Date(decoded.createdAt);
        if (
          !Number.isFinite(beforeDate.getTime()) ||
          !mongoose.Types.ObjectId.isValid(decoded.id)
        ) {
          throw new Error();
        }
        cursorClause = {
          $or: [
            { created_at: { $lt: beforeDate } },
            {
              created_at: beforeDate,
              _id: { $lt: new mongoose.Types.ObjectId(decoded.id) },
            },
          ],
        };
      } catch {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_CURSOR', message: 'Cursor is invalid.' },
        });
      }
    }

    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        data: { items: [], nextCursor: null },
      });
    }

    const query = { user_id: userId };
    if (filter === 'unread') {
      query.read_at = null;
    } else if (filter === 'important') {
      query.priority = 'important';
    }
    if (cursorClause) {
      Object.assign(query, cursorClause);
    }

    const rows = await Notification.find(query)
      .sort({ created_at: -1, _id: -1 })
      .limit(limit + 1)
      .lean();

    const hasMore = rows.length > limit;
    const items = (hasMore ? rows.slice(0, limit) : rows).map(formatNotificationItem);

    let nextCursor = null;
    if (hasMore && items.length > 0) {
      const last = rows[limit - 1];
      nextCursor = Buffer.from(
        JSON.stringify({
          createdAt: new Date(last.created_at).toISOString(),
          id: String(last._id),
        })
      ).toString('base64url');
    }

    return res.json({
      success: true,
      data: {
        items,
        nextCursor,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/notifications/unread-count
 */
export async function getUnreadNotificationCount(req, res, next) {
  try {
    const counts = await getUnreadCountsForUser(req.user.id);
    return res.json({
      success: true,
      data: counts,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/notifications/:id/read
 */
export async function markNotificationReadById(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_ID', message: 'Invalid notification ID.' },
      });
    }

    const existing = await Notification.findOne({ _id: id, user_id: userId });
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Notification not found.' },
      });
    }

    if (!existing.read_at) {
      existing.read_at = new Date();
      await existing.save();
    }

    const counts = await getUnreadCountsForUser(userId);
    return res.json({
      success: true,
      data: {
        notification: formatNotificationItem(existing.toObject()),
        unreadCount: counts.count,
        importantCount: counts.importantCount,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/notifications/read-all
 */
export async function markAllNotificationsRead(req, res, next) {
  try {
    const userId = req.user.id;
    if (mongoose.connection.readyState === 1) {
      await Notification.updateMany(
        { user_id: userId, read_at: null },
        { $set: { read_at: new Date() } }
      );
    }

    return res.json({
      success: true,
      data: {
        unreadCount: 0,
        importantCount: 0,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/notifications/:id
 */
export async function deleteNotificationById(req, res, next) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_ID', message: 'Invalid notification ID.' },
      });
    }

    const deleted = await Notification.findOneAndDelete({ _id: id, user_id: userId });
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Notification not found.' },
      });
    }

    const counts = await getUnreadCountsForUser(userId);
    return res.json({
      success: true,
      data: {
        deleted: true,
        unreadCount: counts.count,
        importantCount: counts.importantCount,
      },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/notifications/read (backward-compatible)
 */
export async function markNotificationsRead(req, res, next) {
  try {
    const userId = req.user.id;
    const { ids, all } = req.body || {};

    if (!all && (!Array.isArray(ids) || ids.length === 0)) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_PAYLOAD',
          message: "Must provide 'ids' array or 'all: true'.",
        },
      });
    }

    if (mongoose.connection.readyState === 1) {
      const now = new Date();
      if (all) {
        await Notification.updateMany(
          { user_id: userId, read_at: null },
          { $set: { read_at: now } }
        );
      } else {
        const validObjectIds = ids
          .filter((id) => mongoose.Types.ObjectId.isValid(id))
          .map((id) => new mongoose.Types.ObjectId(id));

        await Notification.updateMany(
          { user_id: userId, _id: { $in: validObjectIds }, read_at: null },
          { $set: { read_at: now } }
        );
      }
    }

    const counts = await getUnreadCountsForUser(userId);
    return res.json({
      success: true,
      data: {
        unreadCount: counts.count,
        importantCount: counts.importantCount,
      },
    });
  } catch (error) {
    return next(error);
  }
}
