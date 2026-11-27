import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import { formatNotificationItem } from '../utils/notifications.js';

/**
 * GET /api/notifications?limit=&cursor=
 */
export async function listNotifications(req, res, next) {
  try {
    const userId = req.user.id;

    let limit = 20;
    if (req.query.limit !== undefined) {
      const parsed = Number(req.query.limit);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 30) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_LIMIT', message: 'Limit must be an integer between 1 and 30.' },
        });
      }
      limit = parsed;
    }

    if (req.query.cursor) {
      try {
        const decoded = JSON.parse(Buffer.from(req.query.cursor, 'base64url').toString('utf8'));
        const beforeDate = new Date(decoded.createdAt);
        if (!Number.isFinite(beforeDate.getTime()) || !decoded.id) {
          throw new Error();
        }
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

    if (req.query.cursor) {
      try {
        const decoded = JSON.parse(Buffer.from(req.query.cursor, 'base64url').toString('utf8'));
        const beforeDate = new Date(decoded.createdAt);
        if (!Number.isFinite(beforeDate.getTime()) || !decoded.id) {
          throw new Error();
        }
        query.$or = [
          { created_at: { $lt: beforeDate } },
          { created_at: beforeDate, _id: { $lt: new mongoose.Types.ObjectId(decoded.id) } },
        ];
      } catch {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_CURSOR', message: 'Cursor is invalid.' },
        });
      }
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
 * POST /api/notifications/read
 * Body: { ids: string[] } or { all: true }
 */
export async function markNotificationsRead(req, res, next) {
  try {
    const userId = req.user.id;
    const { ids, all } = req.body || {};

    if (!all && (!Array.isArray(ids) || ids.length === 0)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_PAYLOAD', message: "Must provide 'ids' array or 'all: true'." },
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

    const unreadCount = mongoose.connection.readyState === 1
      ? await Notification.countDocuments({ user_id: userId, read_at: null })
      : 0;

    return res.json({
      success: true,
      data: { unreadCount },
    });
  } catch (error) {
    return next(error);
  }
}
