import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import TeamPost from '../models/TeamPost.js';
import TeamMember from '../models/TeamMember.js';
import SkillPost from '../models/SkillPost.js';
import SkillSession from '../models/SkillSession.js';
import SkillRequest from '../models/SkillRequest.js';
import { NOTIFICATION_TEMPLATES } from '../constants/homeTemplates.js';

export const NOTIFICATION_PRIORITY_MAP = Object.freeze({
  request_received: { priority: 'important', tone: 'action-needed' },
  join_request_received: { priority: 'important', tone: 'action-needed' },
  request_declined: { priority: 'important', tone: 'negative' },
  join_request_declined: { priority: 'important', tone: 'negative' },
  member_removed: { priority: 'important', tone: 'negative' },
  connection_cancelled: { priority: 'important', tone: 'negative' },
  session_cancelled: { priority: 'important', tone: 'negative' },
  post_deleted: { priority: 'important', tone: 'negative' },
  request_confirmed: { priority: 'normal', tone: 'positive' },
  join_request_accepted: { priority: 'normal', tone: 'positive' },
  session_set_up: { priority: 'normal', tone: 'positive' },
  team_full: { priority: 'normal', tone: 'info' },
  request_cancelled: { priority: 'normal', tone: 'info' },
  member_left: { priority: 'normal', tone: 'info' },
  session_reminder_24h: { priority: 'important', tone: 'action-needed' },
  session_reminder_1h: { priority: 'important', tone: 'action-needed' },
});

export function getNotificationPriorityAndTone(type) {
  return NOTIFICATION_PRIORITY_MAP[type] || { priority: 'normal', tone: 'info' };
}

function cleanPlainText(value, maxLen = 140) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<[^>]+>/g, '')
    .replace(/[\x00-\x1F\x7F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function toISOUTC(dateInput) {
  if (!dateInput) return new Date().toISOString();
  const d = new Date(dateInput);
  return Number.isFinite(d.getTime()) ? d.toISOString() : new Date().toISOString();
}

/**
 * Inserts notification rows for domain events.
 * Never notifies a user about their own action and never throws into the caller.
 */
export async function notify(event) {
  if (!event || !event.type) return;
  if (mongoose.connection.readyState !== 1) return;

  try {
    const { type, postId, userId, actorId, metadata = {}, dedupeKey } = event;
    const { priority, tone } = getNotificationPriorityAndTone(type);

    // Handle multi-recipient event: post_deleted
    if (type === 'post_deleted' && postId) {
      const members = await TeamMember.find({
        post_id: postId,
        status: 'member',
      }).lean();

      let postTitle = cleanPlainText(metadata.postTitle || '', 120);
      if (!postTitle) {
        const deletedPost = await TeamPost.findById(postId).select('title').lean();
        postTitle = cleanPlainText(deletedPost?.title || 'the team', 120);
      }

      for (const m of members) {
        if (actorId && String(m.user_id) === String(actorId)) continue;
        await Notification.create({
          user_id: m.user_id,
          type: 'post_deleted',
          priority,
          tone,
          actor_id: actorId || null,
          ref_type: 'team_post',
          ref_id: postId,
          payload: { postTitle },
          dedupe_key: `post_deleted:${postId}:${m.user_id}`,
          created_at: new Date(),
        }).catch(() => {});
      }
      return;
    }

    // Never notify user about their own action
    if (!userId || (actorId && String(userId) === String(actorId))) {
      return;
    }

    // Fetch public-only actor snapshot (never email/phone/password)
    let actorName = cleanPlainText(metadata.actorName || '', 80);
    let actorAvatar = cleanPlainText(metadata.actorAvatar || '', 300);
    if ((!actorName || !actorAvatar) && actorId) {
      const actor = await User.findById(actorId).select('name avatarUrl avatar').lean();
      if (!actorName) actorName = cleanPlainText(actor?.name || 'A campus member', 80);
      if (!actorAvatar) {
        actorAvatar = cleanPlainText(actor?.avatarUrl || actor?.avatar || '', 300);
      }
    }

    let postTitle = cleanPlainText(metadata.postTitle || '', 120);
    if (!postTitle && postId) {
      const isTeamType =
        type.startsWith('join_') || type.startsWith('member_') || type === 'team_full';
      if (isTeamType) {
        const teamPost = await TeamPost.findById(postId).select('title').lean();
        postTitle = cleanPlainText(teamPost?.title || '', 120);
      } else {
        const skillPost = await SkillPost.findById(postId).select('title').lean();
        postTitle = cleanPlainText(skillPost?.title || '', 120);
      }
    }

    let ref_type = 'team_post';
    let ref_id = postId;

    if (
      type.startsWith('join_') ||
      type.startsWith('member_') ||
      type === 'post_deleted' ||
      type === 'team_full'
    ) {
      ref_type = 'team_post';
      ref_id = postId;
    } else if (type.startsWith('request_') || type === 'connection_cancelled') {
      ref_type = 'skill_request';
      ref_id = metadata.requestId || postId;
    } else if (type.startsWith('session_')) {
      ref_type = 'skill_session';
      ref_id = metadata.sessionId || postId;
    }

    if (!ref_id) return;

    const payload = {
      actorName,
      actorAvatar,
      postTitle,
      sessionTitle: cleanPlainText(metadata.sessionTitle || postTitle, 120),
      startTime: metadata.startTime || null,
    };

    const windowBucket = Math.floor(Date.now() / 60000);
    const resolvedDedupeKey =
      typeof dedupeKey === 'string' && dedupeKey.trim()
        ? dedupeKey.trim()
        : `${type}:${ref_type}:${ref_id}:${actorId || 'system'}:${windowBucket}`;

    await Notification.create({
      user_id: userId,
      type,
      priority,
      tone,
      actor_id: actorId || null,
      ref_type,
      ref_id,
      payload,
      dedupe_key: resolvedDedupeKey,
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

      const dedupe24h = `session:${sid}:24h`;
      const meta24h = getNotificationPriorityAndTone('session_reminder_24h');
      await Notification.create({
        user_id: userId,
        type: 'session_reminder_24h',
        priority: meta24h.priority,
        tone: meta24h.tone,
        actor_id: null,
        ref_type: 'skill_session',
        ref_id: s._id,
        payload: {
          sessionTitle: cleanPlainText(s.title, 120),
          startTime: toISOUTC(s.startAt),
        },
        dedupe_key: dedupe24h,
        created_at: new Date(),
      }).catch(() => {});

      if (start <= in1h) {
        const dedupe1h = `session:${sid}:1h`;
        const meta1h = getNotificationPriorityAndTone('session_reminder_1h');
        await Notification.create({
          user_id: userId,
          type: 'session_reminder_1h',
          priority: meta1h.priority,
          tone: meta1h.tone,
          actor_id: null,
          ref_type: 'skill_session',
          ref_id: s._id,
          payload: {
            sessionTitle: cleanPlainText(s.title, 120),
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
 * Builds safe plain-text, priority/tone, actor snapshot, and internal href.
 */
export function formatNotificationItem(notification) {
  const type = notification.type;
  const payload = notification.payload || {};
  const templateFn = NOTIFICATION_TEMPLATES[type];
  const rawText = templateFn ? templateFn(payload) : 'You have a new campus notification';
  const text = cleanPlainText(rawText, 240);

  const mapped = getNotificationPriorityAndTone(type);
  const priority =
    notification.priority === 'important' || notification.priority === 'normal'
      ? notification.priority
      : mapped.priority;
  const tone = notification.tone || mapped.tone;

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
  } else if (notification.ref_type === 'skill_post') {
    href = `/skills/${notification.ref_id}`;
  } else if (notification.ref_type === 'skill_session') {
    href = '/sessions';
  } else if (notification.ref_type === 'profile') {
    href = `/profile/${notification.ref_id}`;
  }

  return {
    id: String(notification._id),
    recipientId: String(notification.user_id),
    type: notification.type,
    priority,
    tone,
    text,
    href,
    target: {
      kind: notification.ref_type,
      id: String(notification.ref_id),
    },
    actor: notification.actor_id
      ? {
          id: String(notification.actor_id),
          name: cleanPlainText(payload.actorName || 'A campus member', 80),
          avatarUrl: cleanPlainText(payload.actorAvatar || '', 300),
        }
      : null,
    createdAt: toISOUTC(notification.created_at),
    readAt: notification.read_at ? toISOUTC(notification.read_at) : null,
    read: Boolean(notification.read_at),
  };
}
