import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import TeamPost from '../models/TeamPost.js';
import TeamMember from '../models/TeamMember.js';
import SkillPost from '../models/SkillPost.js';
import SkillSession from '../models/SkillSession.js';
import SkillRequest from '../models/SkillRequest.js';
import { NOTIFICATION_TEMPLATES } from '../constants/homeTemplates.js';

export function toISOUTC(dateInput) {
  if (!dateInput) return new Date().toISOString();
  const d = new Date(dateInput);
  return Number.isFinite(d.getTime()) ? d.toISOString() : new Date().toISOString();
}

/**
 * Inserts notification rows for domain events and logs in development.
 * Never notifies a user about their own action.
 */
export async function notify(event) {
  if (process.env.NODE_ENV !== 'production') {
    const timestamp = new Date().toISOString();
    console.log(`[Notification ${timestamp}] ${event.type}:`, {
      postId: event.postId,
      userId: event.userId,
      actorId: event.actorId,
      metadata: event.metadata,
    });
  }

  if (mongoose.connection.readyState !== 1) return;

  try {
    const { type, postId, userId, actorId, metadata = {} } = event;

    // Handle special multi-recipient event: post_deleted
    if (type === 'post_deleted' && postId) {
      const members = await TeamMember.find({
        post_id: postId,
        status: 'member',
      }).lean();

      let postTitle = metadata.postTitle || '';
      if (!postTitle) {
        const deletedPost = await TeamPost.findById(postId).select('title').lean();
        postTitle = deletedPost?.title || 'the team';
      }

      for (const m of members) {
        if (String(m.user_id) === String(actorId)) continue; // Don't notify actor
        await Notification.create({
          user_id: m.user_id,
          type: 'post_deleted',
          actor_id: actorId || null,
          ref_type: 'team_post',
          ref_id: postId,
          payload: { postTitle },
          created_at: new Date(),
        }).catch(() => {});
      }
      return;
    }

    // Never notify user about their own action
    if (!userId || (actorId && String(userId) === String(actorId))) {
      return;
    }

    // Fetch snapshot metadata
    let actorName = metadata.actorName || '';
    if (!actorName && actorId) {
      const actor = await User.findById(actorId).select('name').lean();
      actorName = actor?.name || 'A campus member';
    }

    let postTitle = metadata.postTitle || '';
    if (!postTitle && postId) {
      const isTeamType = type.startsWith('join_') || type.startsWith('member_');
      if (isTeamType) {
        const teamPost = await TeamPost.findById(postId).select('title').lean();
        postTitle = teamPost?.title || '';
      } else {
        const skillPost = await SkillPost.findById(postId).select('title').lean();
        postTitle = skillPost?.title || '';
      }
    }

    let ref_type = 'team_post';
    let ref_id = postId;

    if (type.startsWith('join_') || type.startsWith('member_') || type === 'post_deleted') {
      ref_type = 'team_post';
      ref_id = postId;
    } else if (type.startsWith('request_') || type === 'connection_cancelled') {
      ref_type = 'skill_request';
      ref_id = metadata.requestId || postId;
    } else if (type.startsWith('session_')) {
      ref_type = 'skill_session';
      ref_id = metadata.sessionId || postId;
    }

    const payload = {
      actorName,
      postTitle,
      sessionTitle: metadata.sessionTitle || postTitle,
      startTime: metadata.startTime || null,
    };

    await Notification.create({
      user_id: userId,
      type,
      actor_id: actorId || null,
      ref_type,
      ref_id,
      payload,
      created_at: new Date(),
    }).catch((err) => {
      if (process.env.NODE_ENV !== 'production') {
        console.error('[Notification insert error]:', err.message);
      }
    });
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[notify error]:', error.message);
    }
  }
}

/**
 * Lazy generation of session reminders (24h and 1h prior).
 * Idempotent via dedupe_key UNIQUE index on Notification schema.
 * Limitation: Reminders are created when client polls /status or /notifications.
 */
export async function generateLazySessionReminders(userId) {
  if (mongoose.connection.readyState !== 1 || !userId) return;

  try {
    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const in1h = new Date(now.getTime() + 60 * 60 * 1000);

    const confirmedRequests = await SkillRequest.find({
      $or: [{ fromId: userId }, { toId: userId }],
      status: 'confirmed',
    })
      .select('_id')
      .lean();

    if (confirmedRequests.length === 0) return;
    const reqIds = confirmedRequests.map((r) => r._id);

    const upcoming = await SkillSession.find({
      requestId: { $in: reqIds },
      status: 'upcoming',
      startAt: { $gt: now, $lte: in24h },
    }).lean();

    for (const s of upcoming) {
      const start = new Date(s.startAt);
      const sid = String(s._id);

      // 24h reminder
      const dedupe24h = `session:${sid}:24h`;
      await Notification.create({
        user_id: userId,
        type: 'session_reminder_24h',
        actor_id: null,
        ref_type: 'skill_session',
        ref_id: s._id,
        payload: {
          sessionTitle: s.title,
          startTime: toISOUTC(s.startAt),
        },
        dedupe_key: dedupe24h,
        created_at: new Date(),
      }).catch(() => {});

      // 1h reminder if starting within 1 hour
      if (start <= in1h) {
        const dedupe1h = `session:${sid}:1h`;
        await Notification.create({
          user_id: userId,
          type: 'session_reminder_1h',
          actor_id: null,
          ref_type: 'skill_session',
          ref_id: s._id,
          payload: {
            sessionTitle: s.title,
            startTime: toISOUTC(s.startAt),
          },
          dedupe_key: dedupe1h,
          created_at: new Date(),
        }).catch(() => {});
      }
    }
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[generateLazySessionReminders error]:', error.message);
    }
  }
}

/**
 * Builds safe text and internal href for a notification.
 */
export function formatNotificationItem(notification) {
  const type = notification.type;
  const payload = notification.payload || {};
  const templateFn = NOTIFICATION_TEMPLATES[type];
  const text = templateFn ? templateFn(payload) : 'You have a new campus notification';

  let href = '/';
  if (notification.ref_type === 'team_post') {
    href = `/find-teammates/${notification.ref_id}`;
  } else if (notification.ref_type === 'skill_request') {
    if (type === 'request_received') {
      href = '/skills/mine?tab=requests';
    } else if (type === 'request_confirmed') {
      href = '/skills/mine?tab=confirmed';
    } else {
      href = '/skills/mine';
    }
  } else if (notification.ref_type === 'skill_session') {
    href = '/sessions';
  }

  return {
    id: String(notification._id),
    type: notification.type,
    text,
    href,
    createdAt: toISOUTC(notification.created_at),
    read: Boolean(notification.read_at),
  };
}
