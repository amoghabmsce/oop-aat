import mongoose from 'mongoose';
import TeamHistory from '../models/TeamHistory.js';
import User from '../models/User.js';
import { sanitizePlainText } from '../utils/profileValidation.js';
import { compactUserExpiredTeams } from '../services/retention/teamHistoryService.js';

const ALLOWED_QUERY_FIELDS = new Set(['cursor', 'limit', 'q']);

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatTeammate = (idStr, user) => {
  if (!user || user.status !== 'active') {
    return {
      id: idStr,
      name: 'Former member',
      department: '',
      year: '',
      avatar: '',
      isFormer: true,
    };
  }
  return {
    id: idStr,
    name: sanitizePlainText(user.name || 'Campus Student'),
    username: user.username || '',
    department: sanitizePlainText(user.department || ''),
    year: user.yearOfStudy || '',
    avatar: user.avatarUrl || user.avatar || '',
    isFormer: false,
  };
};

const encodeCursor = (eventDate, id) => `${eventDate}|${id}`;

const decodeCursor = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const parts = raw.split('|');
  if (parts.length !== 2) return null;
  const [eventDate, id] = parts;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || !mongoose.Types.ObjectId.isValid(id)) {
    return null;
  }
  return { eventDate, id: new mongoose.Types.ObjectId(id) };
};

/**
 * GET /api/teammates/past
 * Owner-scoped cursor-paginated list of past teams and resolved teammates.
 */
export async function listPastTeammates(req, res, next) {
  try {
    for (const key of Object.keys(req.query)) {
      if (!ALLOWED_QUERY_FIELDS.has(key)) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_QUERY', message: `Unknown query parameter: ${key}` },
        });
      }
    }

    const userId = req.user.id;
    const rawLimit = req.query.limit !== undefined ? Number(req.query.limit) : 10;
    if (!Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 20) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_LIMIT', message: 'limit must be an integer between 1 and 20.' },
      });
    }

    const parsedCursor = req.query.cursor ? decodeCursor(req.query.cursor) : null;
    if (req.query.cursor && !parsedCursor) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_CURSOR', message: 'Invalid pagination cursor.' },
      });
    }

    // Lazily & idempotently compact this user's own expired formed teams
    await compactUserExpiredTeams(userId);

    const filter = { ownerId: userId };

    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q) {
      const matchedUsers = await User.find({
        status: 'active',
        name: { $regex: escapeRegex(q), $options: 'i' },
      })
        .select('_id')
        .lean();

      if (matchedUsers.length === 0) {
        return res.json({
          success: true,
          data: { items: [], nextCursor: null },
        });
      }
      filter.teammateIds = { $in: matchedUsers.map((u) => u._id) };
    }

    if (parsedCursor) {
      filter.$or = [
        { eventDate: { $lt: parsedCursor.eventDate } },
        { eventDate: parsedCursor.eventDate, _id: { $lt: parsedCursor.id } },
      ];
    }

    const rows = await TeamHistory.find(filter)
      .sort({ eventDate: -1, _id: -1 })
      .limit(rawLimit + 1)
      .lean();

    const hasMore = rows.length > rawLimit;
    const pageRows = hasMore ? rows.slice(0, rawLimit) : rows;

    const allTeammateIds = Array.from(
      new Set(pageRows.flatMap((r) => (r.teammateIds || []).map((id) => String(id))))
    );

    const users =
      allTeammateIds.length > 0
        ? await User.find({ _id: { $in: allTeammateIds } })
            .select('name department yearOfStudy avatarUrl avatar status')
            .lean()
        : [];

    const userMap = new Map(users.map((u) => [String(u._id), u]));

    const items = pageRows.map((row) => ({
      id: String(row._id),
      postId: row.postId ? String(row.postId) : null,
      title: sanitizePlainText(row.title),
      eventName: sanitizePlainText(row.eventName),
      eventDate: row.eventDate,
      teammates: (row.teammateIds || []).map((tid) => {
        const idStr = String(tid);
        return formatTeammate(idStr, userMap.get(idStr));
      }),
      createdAt: row.createdAt,
    }));

    const last = pageRows[pageRows.length - 1];
    const nextCursor = hasMore && last ? encodeCursor(last.eventDate, String(last._id)) : null;

    return res.json({
      success: true,
      data: { items, nextCursor },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/teammates/past/:id
 * Owner-scoped removal of a single past team history entry (404 for others).
 */
export async function deletePastTeammateEntry(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'History entry not found.' },
      });
    }

    const deleted = await TeamHistory.findOneAndDelete({
      _id: id,
      ownerId: req.user.id,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'History entry not found.' },
      });
    }

    return res.json({
      success: true,
      data: { id },
    });
  } catch (err) {
    return next(err);
  }
}
