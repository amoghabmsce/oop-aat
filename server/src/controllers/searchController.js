import mongoose from 'mongoose';
import User from '../models/User.js';
import TeamPost from '../models/TeamPost.js';
import SkillPost from '../models/SkillPost.js';
import { sanitizePerson, toISOUTC, getTodayCampusTZ } from './homeController.js';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/search?q=
 */
export async function searchCampus(req, res, next) {
  try {
    const allowedParams = ['q'];
    for (const key of Object.keys(req.query)) {
      if (!allowedParams.includes(key)) {
        return res.status(400).json({
          success: false,
          error: { code: 'INVALID_QUERY', message: `Unknown query parameter: ${key}` },
        });
      }
    }

    const q = req.query.q;
    if (typeof q !== 'string') {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_QUERY', message: 'Query parameter q is required.' },
      });
    }

    const trimmed = q.trim();
    if (trimmed.length < 2 || trimmed.length > 50) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_QUERY',
          message: 'Query must be between 2 and 50 characters.',
        },
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        data: {
          people: [],
          teams: [],
          skills: [],
        },
      });
    }

    const escaped = escapeRegex(trimmed);
    const regex = new RegExp(escaped, 'i');
    const todayTZ = getTodayCampusTZ();

    // 1. Search People (up to 5 active, verified users)
    const peopleDocs = await User.find({
      status: 'active',
      emailVerified: { $ne: false },
      $or: [
        { name: regex },
        { department: regex },
        { skillsITeach: regex },
        { skillsIWantToLearn: regex },
        { interests: regex },
      ],
    })
      .limit(5)
      .lean();

    const people = peopleDocs.map((p) => ({
      id: String(p._id),
      name: p.name || 'Campus Student',
      department: p.department || '',
      year: p.yearOfStudy || '',
      avatar: p.avatarUrl || '',
      skillsITeach: Array.isArray(p.skillsITeach) ? p.skillsITeach : [],
      skillsIWantToLearn: Array.isArray(p.skillsIWantToLearn) ? p.skillsIWantToLearn : [],
      interests: Array.isArray(p.interests) ? p.interests : [],
    }));

    // 2. Search Team Requests (up to 5 open, active, non-expired, spots left)
    const teamDocs = await TeamPost.find({
      status: 'open',
      $or: [
        { title: regex },
        { description: regex },
        { event_name: regex },
        { skills: regex },
        { 'roles.role_name': regex },
        { roles: regex },
      ],
    })
      .populate('host_id')
      .sort({ created_at: -1 })
      .limit(20)
      .lean();

    const teams = [];
    for (const tp of teamDocs) {
      const host = tp.host_id;
      if (!host || host.status !== 'active' || host.emailVerified === false) continue;
      const isFull = (tp.member_count || 1) >= (tp.team_size || 4);
      if (isFull) continue;
      const isExpired = tp.apply_by && tp.apply_by < todayTZ;
      if (isExpired) continue;

      teams.push({
        id: String(tp._id),
        title: tp.title,
        eventName: tp.event_name,
        description: tp.description,
        skills: Array.isArray(tp.skills) ? tp.skills : [],
        teamSize: tp.team_size || 4,
        memberCount: tp.member_count || 1,
        applyBy: tp.apply_by || null,
        author: sanitizePerson(host),
        createdAt: toISOUTC(tp.created_at),
      });

      if (teams.length >= 5) break;
    }

    // 3. Search Skill Posts (up to 5 open, active author)
    const skillDocs = await SkillPost.find({
      status: 'open',
      $or: [
        { title: regex },
        { description: regex },
        { category: regex },
        { tags: regex },
      ],
    })
      .populate('authorId')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const skills = [];
    for (const sp of skillDocs) {
      const author = sp.authorId;
      if (!author || author.status !== 'active' || author.emailVerified === false) continue;

      skills.push({
        id: String(sp._id),
        title: sp.title,
        description: sp.description,
        type: sp.type,
        category: sp.category,
        tags: Array.isArray(sp.tags) ? sp.tags : [],
        availability: sp.availability || '',
        author: sanitizePerson(author),
        createdAt: toISOUTC(sp.createdAt),
      });

      if (skills.length >= 5) break;
    }

    return res.json({
      success: true,
      data: {
        people,
        teams,
        skills,
      },
    });
  } catch (error) {
    return next(error);
  }
}

