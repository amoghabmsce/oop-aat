import mongoose from 'mongoose';
import User from '../models/User.js';
import TeamPost from '../models/TeamPost.js';
import SkillPost from '../models/SkillPost.js';
import { sanitizePlainText } from '../utils/profileValidation.js';

export async function getUserProfile(req, res, next) {
  try {
    const userId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User not found.' },
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User not found.' },
      });
    }

    const user = await User.findById(userId).lean();

    // 404 for unknown, suspended, unverified or pending users, without revealing which
    if (!user || user.status !== 'active' || user.emailVerified === false) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User not found.' },
      });
    }

    // Counts: visible team requests + visible skill posts
    const [teamCount, skillCount] = await Promise.all([
      TeamPost.countDocuments({
        host_id: userId,
        status: { $in: ['open', 'closed'] },
      }),
      SkillPost.countDocuments({
        authorId: userId,
        status: { $in: ['open', 'closed'] },
      }),
    ]);

    // Member since in YYYY-MM
    let memberSince = '2026-11';
    if (user.createdAt) {
      const d = new Date(user.createdAt);
      if (Number.isFinite(d.getTime())) {
        const year = d.getUTCFullYear();
        const month = String(d.getUTCMonth() + 1).padStart(2, '0');
        memberSince = `${year}-${month}`;
      }
    }

    const showEmail = process.env.PROFILE_SHOW_EMAIL_TO_CAMPUS === 'true';

    const avatar = user.avatarKey
      ? `/api/profiles/${userId}/avatar`
      : user.avatarUrl || user.avatar || '';

    const profileData = {
      id: String(user._id),
      fullName: sanitizePlainText(user.name),
      avatar,
      cover: user.cover || 'atlas',
      role: user.role,
      username: sanitizePlainText(user.username || ''),
      pronouns: sanitizePlainText(user.pronouns || ''),
      headline: sanitizePlainText(user.headline || ''),
      bio: sanitizePlainText(user.bio || ''),
      location: sanitizePlainText(user.location || ''),
      department: sanitizePlainText(user.department || ''),
      year: user.role === 'student' ? user.yearOfStudy || '' : '',
      interests: Array.isArray(user.interests) ? user.interests : [],
      skillsITeach: Array.isArray(user.skillsITeach ?? user.skillsToShare)
        ? user.skillsITeach ?? user.skillsToShare
        : [],
      skillsIWantToLearn: Array.isArray(user.skillsIWantToLearn ?? user.skillsToLearn)
        ? user.skillsIWantToLearn ?? user.skillsToLearn
        : [],
      availabilityStatus: user.availabilityStatus || '',
      counts: {
        posts: teamCount + skillCount,
      },
      memberSince,
      ...(showEmail ? { email: user.email } : {}),
    };

    return res.json({
      success: true,
      data: { profile: profileData },
    });
  } catch (error) {
    return next(error);
  }
}

