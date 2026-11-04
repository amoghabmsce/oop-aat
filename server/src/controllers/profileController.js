import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { fileTypeFromBuffer } from 'file-type';
import User from '../models/User.js';
import { isEmailAdmin } from '../utils/adminCheck.js';
import { matchesAllowedEmailDomain } from '../utils/emailDomain.js';
import { sanitizePlainText, validateProfileUpdate } from '../utils/profileValidation.js';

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

const getProfilePayload = (user) => {
  const id = getUserId(user);
  const avatarUrl = user.avatarKey
    ? `/api/profiles/${id}/avatar`
    : user.avatarUrl || user.avatar || '';

  return {
    id,
    fullName: sanitizePlainText(user.name),
    avatarUrl,
    cover: user.cover || 'atlas',
    role: user.role,
    username: sanitizePlainText(user.username),
    pronouns: sanitizePlainText(user.pronouns),
    headline: sanitizePlainText(user.headline),
    bio: sanitizePlainText(user.bio),
    location: sanitizePlainText(user.location),
    department: sanitizePlainText(user.department),
    yearOfStudy: user.role === 'student' ? user.yearOfStudy || '' : '',
    interests: normalizeTags(user.interests),
    skillsITeach: normalizeTags(user.skillsITeach ?? user.skillsToShare),
    skillsIWantToLearn: normalizeTags(user.skillsIWantToLearn ?? user.skillsToLearn),
    availabilityStatus: user.availabilityStatus || '',
    collegeEmail: user.email,
    emailVerified: Boolean(user.emailVerified),
    emailDomainAllowed: isEmailAdmin(user.email) || matchesAllowedEmailDomain(user.email),
    postCount: 0,
    clubCount: 0,
    eventCount: 0,
    memberSince: user.createdAt,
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
    return res.json({ success: true, data: { profile: getProfilePayload(user) } });
  } catch (error) {
    return next(error);
  }
};

export const getProfile = async (req, res, next) => {
  try {
    const user = await findAccessibleProfile(req.params.userId);
    if (!user) return notFound(res);
    return res.json({ success: true, data: { profile: getProfilePayload(user) } });
  } catch (error) {
    return next(error);
  }
};

export const updateOwnProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+avatarKey');
    if (!user || user.status !== 'active') return notFound(res);
    const updates = validateProfileUpdate(req.body, user.role);
    if (user.role !== 'student') delete updates.yearOfStudy;

    if (updates.username) {
      const usernameTaken = await User.exists({
        _id: { $ne: user._id },
        username: updates.username,
      });
      if (usernameTaken) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'PROFILE_USERNAME_TAKEN',
            field: 'username',
            message: 'That username is taken.',
          },
        });
      }
    }

    for (const [field, value] of Object.entries(updates)) {
      user.set(field, value);
    }
    await user.save();

    return res.json({
      success: true,
      data: { profile: getProfilePayload(user) },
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
