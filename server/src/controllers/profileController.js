import mongoose from 'mongoose';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { fileTypeFromBuffer } from 'file-type';
import User from '../models/User.js';
import SkillPost from '../models/SkillPost.js';
import TeamPost from '../models/TeamPost.js';
import TeamMember from '../models/TeamMember.js';
import { getTodayInCampusTz } from '../config/campus.js';
import { isEmailAdmin } from '../utils/adminCheck.js';
import { matchesAllowedEmailDomain } from '../utils/emailDomain.js';
import { sanitizePlainText, validateProfileUpdate } from '../utils/profileValidation.js';
import {
  USERNAME_CHANGE_COOLDOWN_DAYS,
  validateUsername,
} from '../../../shared/validators/username.js';

const avatarDirectory = fileURLToPath(
  new URL('../../uploads/profile-avatars/', import.meta.url)
);
const MAX_AVATAR_SIZE = 2 * 1024 * 1024;

const getUserId = (user) => String(user._id);

const normalizeTags = (tags) => {
  if (!Array.isArray(tags)) return [];
  const unique = new Set();
  const result = [];
  for (const tag of tags) {
    if (typeof tag !== 'string') continue;
    const text = sanitizePlainText(tag);
    const normalized = text.toLowerCase();
    if (!text || text.length > 24 || unique.has(normalized)) continue;
    unique.add(normalized);
    result.push(text);
    if (result.length === 10) break;
  }
  return result;
};

const formatPublicPerson = (u) => ({
  id: String(u._id),
  name: sanitizePlainText(u.name || 'Campus Student'),
  username: u.username || '',
  department: sanitizePlainText(u.department || ''),
  year: u.yearOfStudy || '',
  avatar: u.avatarKey ? `/api/profiles/${u._id}/avatar` : u.avatarUrl || u.avatar || '',
});

const computeTeamStatus = (post, today) => {
  if (post.status === 'closed') return 'closed';
  if (post.event_date && post.event_date < today) return 'expired';
  if (post.apply_by && post.apply_by < today) return 'expired';
  if ((post.member_count || 1) >= (post.team_size || 4)) return 'full';
  return 'open';
};

async function computeProfileCounts(userId) {
  if (
    mongoose.connection.readyState !== 1 &&
    SkillPost.countDocuments === mongoose.Model.countDocuments
  ) {
    return { posts: 0, teams: 0 };
  }
  const today = getTodayInCampusTz();
  const [skillCount, teamCount, hostedOngoing, memberRows] = await Promise.all([
    SkillPost.countDocuments({ authorId: userId }),
    TeamPost.countDocuments({ host_id: userId, status: { $ne: 'draft' } }),
    TeamPost.find({
      host_id: userId,
      status: { $ne: 'draft' },
      event_date: { $gte: today },
    })
      .select('_id')
      .lean(),
    TeamMember.find({ user_id: userId, status: 'member' }).select('post_id').lean(),
  ]);

  const ongoingIds = new Set(hostedOngoing.map((p) => String(p._id)));
  const memberPostIds = memberRows
    .map((m) => m.post_id)
    .filter((id) => id && !ongoingIds.has(String(id)));

  if (memberPostIds.length > 0) {
    const joinedOngoing = await TeamPost.find({
      _id: { $in: memberPostIds },
      status: { $ne: 'draft' },
      event_date: { $gte: today },
    })
      .select('_id')
      .lean();
    for (const p of joinedOngoing) ongoingIds.add(String(p._id));
  }

  return {
    posts: skillCount + teamCount,
    teams: ongoingIds.size,
  };
}

const getProfilePayload = (user, { isOwner = false, counts = { posts: 0, teams: 0 } } = {}) => {
  const id = getUserId(user);
  const avatarUrl = user.avatarKey
    ? `/api/profiles/${id}/avatar`
    : user.avatarUrl || user.avatar || '';

  let memberSince = '2026-11';
  if (user.createdAt) {
    const d = new Date(user.createdAt);
    if (Number.isFinite(d.getTime())) {
      memberSince = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    }
  }

  return {
    id,
    fullName: sanitizePlainText(user.name),
    name: sanitizePlainText(user.name),
    username: user.username || '',
    avatarUrl,
    avatar: avatarUrl,
    cover: user.cover || 'atlas',
    role: user.role,
    pronouns: sanitizePlainText(user.pronouns),
    headline: sanitizePlainText(user.headline),
    bio: sanitizePlainText(user.bio),
    location: sanitizePlainText(user.location),
    department: sanitizePlainText(user.department),
    yearOfStudy: user.role === 'student' ? user.yearOfStudy || '' : '',
    year: user.role === 'student' ? user.yearOfStudy || '' : '',
    interests: normalizeTags(user.interests),
    skillsITeach: normalizeTags(user.skillsITeach ?? user.skillsToShare),
    skillsIWantToLearn: normalizeTags(user.skillsIWantToLearn ?? user.skillsToLearn),
    availabilityStatus: user.availabilityStatus || '',
    memberSince,
    counts,
    ...(isOwner
      ? {
          collegeEmail: user.email,
          email: user.email,
          emailVerified: Boolean(user.emailVerified),
          emailDomainAllowed: isEmailAdmin(user.email) || matchesAllowedEmailDomain(user.email),
          usernameChangedAt: user.usernameChangedAt || null,
        }
      : {}),
  };
};

const notFound = (res) =>
  res.status(404).json({
    success: false,
    error: { code: 'PROFILE_NOT_FOUND', message: 'Profile not found.' },
  });

const findAccessibleProfile = async (id) => {
  if (!/^[a-f\d]{24}$/i.test(String(id))) return null;
  const user = await User.findById(id).select('+avatarKey');
  if (!user || user.status !== 'active') return null;
  return user;
};

export const getOwnProfile = async (req, res, next) => {
  try {
    const user = await findAccessibleProfile(req.user.id);
    if (!user) return notFound(res);
    const counts = await computeProfileCounts(user._id);
    return res.json({
      success: true,
      data: { profile: getProfilePayload(user, { isOwner: true, counts }) },
    });
  } catch (error) {
    return next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const user = await findAccessibleProfile(req.params.userId);
    if (!user) return notFound(res);
    const isOwner = String(req.user.id) === String(user._id);
    const counts = await computeProfileCounts(user._id);
    return res.json({
      success: true,
      data: { profile: getProfilePayload(user, { isOwner, counts }) },
    });
  } catch (error) {
    return next(error);
  }
};

export const getProfileByUsername = async (req, res, next) => {
  try {
    const normalized = String(req.params.username || '').trim().toLowerCase();
    if (!normalized) return notFound(res);
    const user = await User.findOne({ username: normalized, status: 'active' }).select(
      '+avatarKey'
    );
    if (!user) return notFound(res);
    const isOwner = String(req.user.id) === String(user._id);
    const counts = await computeProfileCounts(user._id);
    return res.json({
      success: true,
      data: { profile: getProfilePayload(user, { isOwner, counts }) },
    });
  } catch (error) {
    return next(error);
  }
};

export const updateOwnUsername = async (req, res, next) => {
  try {
    const check = validateUsername(req.body?.username);
    if (!check.valid) {
      return res.status(400).json({
        success: false,
        error: {
          code: check.code,
          field: 'username',
          message: check.message,
        },
      });
    }

    const user = await User.findById(req.user.id).select('+avatarKey');
    if (!user || user.status !== 'active') return notFound(res);

    if (user.username === check.normalized) {
      const counts = await computeProfileCounts(user._id);
      return res.json({
        success: true,
        data: { profile: getProfilePayload(user, { isOwner: true, counts }) },
      });
    }

    if (user.username && user.usernameChangedAt) {
      const cooldownMs = USERNAME_CHANGE_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
      const nextAllowed = new Date(new Date(user.usernameChangedAt).getTime() + cooldownMs);
      if (Date.now() < nextAllowed.getTime()) {
        return res.status(429).json({
          success: false,
          error: {
            code: 'USERNAME_CHANGE_COOLDOWN',
            field: 'username',
            message: `You can change your Campus Connect ID again after ${nextAllowed.toISOString().slice(0, 10)}.`,
            nextAllowedAt: nextAllowed.toISOString(),
          },
        });
      }
    }

    const taken = await User.exists({
      _id: { $ne: user._id },
      username: check.normalized,
    });
    if (taken) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'USERNAME_TAKEN',
          field: 'username',
          message: 'That Campus Connect ID is already taken.',
        },
      });
    }

    user.username = check.normalized;
    user.usernameChangedAt = new Date();
    await user.save();

    const counts = await computeProfileCounts(user._id);
    return res.json({
      success: true,
      data: { profile: getProfilePayload(user, { isOwner: true, counts }) },
    });
  } catch (error) {
    if (error?.code === 11000 && error?.keyPattern?.username) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'USERNAME_TAKEN',
          field: 'username',
          message: 'That Campus Connect ID is already taken.',
        },
      });
    }
    return next(error);
  }
};

export const getProfilePosts = async (req, res, next) => {
  try {
    const allowedParams = new Set(['section', 'kind', 'cursor', 'limit']);
    for (const key of Object.keys(req.query)) {
      if (!allowedParams.has(key)) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_QUERY', message: `Unknown query parameter: ${key}` },
        });
      }
    }

    const section = req.query.section || 'created';
    const kind = req.query.kind || 'all';
    const limit = req.query.limit !== undefined ? Number(req.query.limit) : 10;
    const offset = req.query.cursor !== undefined ? Number(req.query.cursor) : 0;

    if (!['created', 'ongoing'].includes(section)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_SECTION', message: 'section must be created or ongoing.' },
      });
    }
    if (!['all', 'skills', 'teams'].includes(kind)) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_KIND', message: 'kind must be all, skills, or teams.' },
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

    const user = await findAccessibleProfile(req.params.userId);
    if (!user) return notFound(res);

    const today = getTodayInCampusTz();
    const authorPublic = formatPublicPerson(user);

    if (section === 'ongoing') {
      const [hostedPosts, memberRows] = await Promise.all([
        TeamPost.find({
          host_id: user._id,
          status: { $ne: 'draft' },
          event_date: { $gte: today },
        })
          .sort({ created_at: -1 })
          .lean(),
        TeamMember.find({ user_id: user._id, status: 'member' }).select('post_id').lean(),
      ]);

      const hostedIds = new Set(hostedPosts.map((p) => String(p._id)));
      const joinedPostIds = memberRows
        .map((m) => m.post_id)
        .filter((id) => id && !hostedIds.has(String(id)));

      const joinedPosts =
        joinedPostIds.length > 0
          ? await TeamPost.find({
              _id: { $in: joinedPostIds },
              status: { $ne: 'draft' },
              event_date: { $gte: today },
            })
              .sort({ created_at: -1 })
              .lean()
          : [];

      const combined = [
        ...hostedPosts.map((p) => ({ ...p, profileRole: 'host' })),
        ...joinedPosts.map((p) => ({ ...p, profileRole: 'member' })),
      ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      const page = combined.slice(offset, offset + limit);
      const nextCursor = offset + limit < combined.length ? String(offset + limit) : null;

      const pagePostIds = page.map((p) => p._id);
      const hostIds = Array.from(new Set(page.map((p) => String(p.host_id))));
      const [hosts, allMembers] = await Promise.all([
        hostIds.length > 0
          ? User.find({ _id: { $in: hostIds } })
              .select('name username department yearOfStudy avatarUrl avatar avatarKey')
              .lean()
          : [],
        pagePostIds.length > 0
          ? TeamMember.find({ post_id: { $in: pagePostIds }, status: 'member' })
              .populate('user_id', 'name username department yearOfStudy avatarUrl avatar avatarKey status')
              .lean()
          : [],
      ]);

      const hostMap = new Map(hosts.map((h) => [String(h._id), formatPublicPerson(h)]));
      const membersByPost = new Map();
      for (const m of allMembers) {
        if (!m.user_id || m.user_id.status !== 'active') continue;
        const pid = String(m.post_id);
        if (!membersByPost.has(pid)) membersByPost.set(pid, []);
        if (membersByPost.get(pid).length < 5) {
          membersByPost.get(pid).push(formatPublicPerson(m.user_id));
        }
      }

      const items = page.map((tp) => ({
        kind: 'team',
        id: String(tp._id),
        title: tp.title,
        event_name: tp.event_name,
        event_date: tp.event_date,
        event_location: tp.event_location,
        category: tp.category,
        description: tp.description,
        skills: Array.isArray(tp.skills) ? tp.skills : [],
        roles: Array.isArray(tp.roles) ? tp.roles : [],
        team_size: tp.team_size || 4,
        member_count: tp.member_count || 1,
        apply_by: tp.apply_by,
        status: computeTeamStatus(tp, today),
        host: hostMap.get(String(tp.host_id)) || authorPublic,
        profileRole: tp.profileRole,
        teammates: membersByPost.get(String(tp._id)) || [],
        created_at: tp.created_at,
      }));

      return res.json({ success: true, data: { items, nextCursor } });
    }

    // section === 'created'
    const [skillDocs, teamDocs] = await Promise.all([
      kind === 'teams'
        ? []
        : SkillPost.find({ authorId: user._id }).sort({ createdAt: -1 }).lean(),
      kind === 'skills'
        ? []
        : TeamPost.find({ host_id: user._id, status: { $ne: 'draft' } })
            .sort({ created_at: -1 })
            .lean(),
    ]);

    const merged = [
      ...skillDocs.map((sp) => ({
        kind: 'skill',
        sortAt: new Date(sp.createdAt).getTime(),
        payload: {
          kind: 'skill',
          id: String(sp._id),
          title: sp.title,
          type: sp.type,
          category: sp.category,
          tags: Array.isArray(sp.tags) ? sp.tags : [],
          description: sp.description,
          availability: sp.availability || '',
          status: sp.status,
          author: authorPublic,
          createdAt: sp.createdAt,
        },
      })),
      ...teamDocs.map((tp) => ({
        kind: 'team',
        sortAt: new Date(tp.created_at).getTime(),
        payload: {
          kind: 'team',
          id: String(tp._id),
          title: tp.title,
          event_name: tp.event_name,
          event_date: tp.event_date,
          event_location: tp.event_location,
          category: tp.category,
          description: tp.description,
          skills: Array.isArray(tp.skills) ? tp.skills : [],
          roles: Array.isArray(tp.roles) ? tp.roles : [],
          team_size: tp.team_size || 4,
          member_count: tp.member_count || 1,
          apply_by: tp.apply_by,
          status: computeTeamStatus(tp, today),
          host: authorPublic,
          created_at: tp.created_at,
        },
      })),
    ].sort((a, b) => b.sortAt - a.sortAt);

    const pageItems = merged.slice(offset, offset + limit).map((x) => x.payload);
    const nextCursor = offset + limit < merged.length ? String(offset + limit) : null;

    return res.json({ success: true, data: { items: pageItems, nextCursor } });
  } catch (error) {
    return next(error);
  }
};

export async function applyProfileUpdate(userId, rawBody) {
  const user = await User.findById(userId).select('+avatarKey');
  if (!user || user.status !== 'active') {
    const err = new Error('Profile not found.');
    err.statusCode = 404;
    err.code = 'PROFILE_NOT_FOUND';
    throw err;
  }

  const updates = validateProfileUpdate(rawBody, user.role);
  if (user.role !== 'student') delete updates.yearOfStudy;

  if (Object.hasOwn(updates, 'username')) {
    if (updates.username !== user.username) {
      const err = new Error('Use the Campus Connect ID endpoint to change your username.');
      err.statusCode = 400;
      err.code = 'USE_USERNAME_ENDPOINT';
      err.field = 'username';
      throw err;
    }
    delete updates.username;
  }

  for (const [field, value] of Object.entries(updates)) {
    user.set(field, value);
  }
  await user.save();

  const counts = await computeProfileCounts(user._id);
  return getProfilePayload(user, { isOwner: true, counts });
}

export const updateOwnProfile = async (req, res, next) => {
  try {
    const profile = await applyProfileUpdate(req.user.id, req.body);
    return res.json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    if (error?.code === 11000 && error?.keyPattern?.username) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'PROFILE_USERNAME_TAKEN',
          field: 'username',
          message: 'That username is taken.',
        },
      });
    }
    return next(error);
  }
};

export const uploadOwnAvatar = async (req, res, next) => {
  let newPath;
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: { code: 'PROFILE_AVATAR_REQUIRED', message: 'Choose a JPG or PNG image.' },
      });
    }
    if (req.file.size > MAX_AVATAR_SIZE) {
      return res.status(413).json({
        success: false,
        error: {
          code: 'PROFILE_AVATAR_TOO_LARGE',
          message: 'Avatar must be 2 MB or smaller.',
        },
      });
    }

    const detectedType = await fileTypeFromBuffer(req.file.buffer);
    if (!detectedType || !['image/jpeg', 'image/png'].includes(detectedType.mime)) {
      return res.status(415).json({
        success: false,
        error: {
          code: 'PROFILE_AVATAR_INVALID_TYPE',
          message: 'Avatar must be a valid JPG or PNG image.',
        },
      });
    }

    const user = await User.findById(req.user.id).select('+avatarKey');
    if (!user || user.status !== 'active') return notFound(res);

    await fs.mkdir(avatarDirectory, { recursive: true });
    const extension = detectedType.mime === 'image/png' ? 'png' : 'jpg';
    const avatarKey = `${crypto.randomUUID()}.${extension}`;
    newPath = path.join(avatarDirectory, avatarKey);
    await fs.writeFile(newPath, req.file.buffer, { flag: 'wx', mode: 0o600 });

    const oldAvatarKey = user.avatarKey;
    user.avatarKey = avatarKey;
    user.avatarUrl = `/api/profiles/${getUserId(user)}/avatar`;
    await user.save();

    if (oldAvatarKey) {
      try {
        await fs.rm(path.join(avatarDirectory, path.basename(oldAvatarKey)), {
          force: true,
        });
      } catch (cleanupError) {
        console.error('[Profile avatar cleanup failed]:', cleanupError);
      }
    }

    return res.json({
      success: true,
      data: { profile: getProfilePayload(user) },
    });
  } catch (error) {
    if (newPath) {
      try {
        await fs.rm(newPath, { force: true });
      } catch (cleanupError) {
        console.error('[Profile avatar rollback failed]:', cleanupError);
      }
    }
    return next(error);
  }
};

export const getProfileAvatar = async (req, res, next) => {
  try {
    const user = await findAccessibleProfile(req.params.userId);
    if (!user?.avatarKey) return notFound(res);

    const avatarKey = path.basename(user.avatarKey);
    const avatarPath = path.join(avatarDirectory, avatarKey);
    const extension = path.extname(avatarKey).toLowerCase();
    res.type(extension === '.png' ? 'image/png' : 'image/jpeg');
    res.set('Cache-Control', 'private, no-store');
    return res.sendFile(avatarPath, (error) => {
      if (error && !res.headersSent) {
        if (error.code === 'ENOENT') return notFound(res);
        return next(error);
      }
    });
  } catch (error) {
    return next(error);
  }
};
