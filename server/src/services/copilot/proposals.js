import mongoose from 'mongoose';
import User from '../../models/User.js';
import CopilotProfileProposal from '../../models/CopilotProfileProposal.js';
import { applyProfileUpdate } from '../../controllers/profileController.js';
import {
  sanitizePlainText,
  validateProfileUpdate,
} from '../../utils/profileValidation.js';
import { DEPARTMENTS } from '../../../../shared/constants/departments.js';
import { COPILOT_LIMITS } from './constants.js';
import { invalidateSuggestionsCache } from './suggestions.js';

export const ALLOWED_PROPOSAL_FIELDS = [
  'headline',
  'bio',
  'location',
  'pronouns',
  'interests',
  'availabilityStatus',
  'skillsITeach',
  'skillsIWantToLearn',
  'department',
  'yearOfStudy',
];

export const FORBIDDEN_PROPOSAL_FIELDS = [
  'role',
  'status',
  'email',
  'password',
  'refreshToken',
  'tokens',
  'avatar',
  'avatarUrl',
  'avatarKey',
  'cover',
  'username',
  'emailVerified',
  'googleId',
];

const STUDENT_YEARS = ['1st', '2nd', '3rd', '4th', 'Postgraduate'];

function proposalError(statusCode, code, message, field = null) {
  const err = new Error(message);
  err.statusCode = statusCode;
  err.code = code;
  if (field) err.field = field;
  return err;
}

function isValueGrounded(val, userMessage, existingProfile) {
  const msgLower = String(userMessage || '').toLowerCase();
  const profileStr = JSON.stringify(existingProfile || {}).toLowerCase();
  const needle = String(val || '')
    .trim()
    .toLowerCase();
  if (!needle) return true;
  return msgLower.includes(needle) || profileStr.includes(needle);
}

/**
 * Validates model-proposed profile updates and stores a 15-minute pending proposal.
 * Never writes to User.
 */
export async function createProfileProposal({ userId, rawArgs, userMessage }) {
  if (!rawArgs || typeof rawArgs !== 'object' || Array.isArray(rawArgs)) {
    throw proposalError(400, 'VALIDATION_ERROR', 'Invalid profile proposal arguments.');
  }

  for (const key of Object.keys(rawArgs)) {
    if (FORBIDDEN_PROPOSAL_FIELDS.includes(key)) {
      throw proposalError(
        400,
        'FORBIDDEN_FIELD',
        `Field "${key}" cannot be updated by Copilot.`,
        key
      );
    }
    if (!ALLOWED_PROPOSAL_FIELDS.includes(key)) {
      throw proposalError(
        400,
        'VALIDATION_ERROR',
        `Unsupported profile field: ${key}`,
        key
      );
    }
  }

  const user = await User.findById(userId).lean();
  if (!user || user.status !== 'active') {
    throw proposalError(404, 'PROFILE_NOT_FOUND', 'Profile not found.');
  }

  if (rawArgs.department !== undefined && !DEPARTMENTS.includes(rawArgs.department)) {
    throw proposalError(
      400,
      'VALIDATION_ERROR',
      'Department must be in the campus departments list.',
      'department'
    );
  }
  if (rawArgs.yearOfStudy !== undefined && !STUDENT_YEARS.includes(rawArgs.yearOfStudy)) {
    throw proposalError(
      400,
      'VALIDATION_ERROR',
      'yearOfStudy must be one of 1st, 2nd, 3rd, 4th, or Postgraduate.',
      'yearOfStudy'
    );
  }

  // Validate using the exact same validator as PATCH /api/profiles/me
  const validated = validateProfileUpdate(rawArgs, user.role);
  if (Object.keys(validated).length === 0) {
    throw proposalError(400, 'VALIDATION_ERROR', 'No valid profile fields proposed.');
  }

  // Enforce grounding: structured values and tags must appear in userMessage or existing profile
  for (const [field, val] of Object.entries(validated)) {
    if (Array.isArray(val)) {
      for (const tag of val) {
        if (!isValueGrounded(tag, userMessage, user)) {
          throw proposalError(
            400,
            'UNGROUNDED_VALUE',
            `Proposed ${field} tag "${tag}" is not grounded in your message or profile.`,
            field
          );
        }
      }
    } else if (
      [
        'location',
        'department',
        'yearOfStudy',
        'pronouns',
        'availabilityStatus',
      ].includes(field) &&
      val &&
      !isValueGrounded(val, userMessage, user)
    ) {
      throw proposalError(
        400,
        'UNGROUNDED_VALUE',
        `Proposed ${field} value is not grounded in your message or profile.`,
        field
      );
    }
  }

  const before = {};
  const after = {};
  for (const field of Object.keys(validated)) {
    if (field === 'skillsITeach') {
      before[field] = user.skillsITeach ?? user.skillsToShare ?? [];
    } else if (field === 'skillsIWantToLearn') {
      before[field] = user.skillsIWantToLearn ?? user.skillsToLearn ?? [];
    } else {
      before[field] = user[field] ?? (Array.isArray(validated[field]) ? [] : '');
    }
    after[field] = validated[field];
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + COPILOT_LIMITS.PROPOSAL_TTL_MS);

  const proposal = await CopilotProfileProposal.create({
    ownerId: userId,
    before,
    after,
    profileUpdatedAt: user.updatedAt || null,
    createdFrom: sanitizePlainText(userMessage).slice(0, 300),
    expiresAt,
    status: 'pending',
  });

  return {
    proposalId: String(proposal._id),
    before: proposal.before,
    after: proposal.after,
    status: proposal.status,
    expiresAt: proposal.expiresAt.toISOString(),
  };
}

/**
 * Confirms a pending proposal and applies it via the shared applyProfileUpdate service.
 */
export async function confirmProfileProposal(proposalId, userId) {
  if (!mongoose.Types.ObjectId.isValid(proposalId)) {
    throw proposalError(400, 'INVALID_ID', 'Invalid proposal ID.');
  }

  const proposal = await CopilotProfileProposal.findOne({
    _id: proposalId,
    ownerId: userId,
  });
  if (!proposal) {
    throw proposalError(404, 'NOT_FOUND', 'Proposal not found.');
  }

  if (proposal.status === 'applied') {
    return { proposal: formatProposal(proposal), alreadyApplied: true };
  }
  if (proposal.status === 'cancelled') {
    throw proposalError(
      400,
      'PROPOSAL_CANCELLED',
      'This proposal has already been cancelled.'
    );
  }
  if (proposal.status === 'expired' || proposal.expiresAt.getTime() <= Date.now()) {
    if (proposal.status !== 'expired') {
      proposal.status = 'expired';
      await proposal.save();
    }
    throw proposalError(
      400,
      'PROPOSAL_EXPIRED',
      'This proposal has expired. Please ask Copilot again.'
    );
  }

  const currentUser = await User.findById(userId).select('updatedAt').lean();
  if (!currentUser) {
    throw proposalError(404, 'PROFILE_NOT_FOUND', 'Profile not found.');
  }

  const currentUpdatedMs = currentUser.updatedAt
    ? new Date(currentUser.updatedAt).getTime()
    : 0;
  const snapshotMs = proposal.profileUpdatedAt
    ? new Date(proposal.profileUpdatedAt).getTime()
    : 0;
  if (currentUpdatedMs > snapshotMs) {
    throw proposalError(
      409,
      'PROPOSAL_STALE',
      'Your profile changed after this proposal was created. Please generate a new proposal.'
    );
  }

  const profile = await applyProfileUpdate(userId, proposal.after);
  proposal.status = 'applied';
  await proposal.save();

  await invalidateSuggestionsCache(userId).catch(() => {});

  return {
    proposal: formatProposal(proposal),
    profile,
    alreadyApplied: false,
  };
}

/**
 * Cancels a pending proposal (owner-only, idempotent).
 */
export async function cancelProfileProposal(proposalId, userId) {
  if (!mongoose.Types.ObjectId.isValid(proposalId)) {
    throw proposalError(400, 'INVALID_ID', 'Invalid proposal ID.');
  }

  const proposal = await CopilotProfileProposal.findOne({
    _id: proposalId,
    ownerId: userId,
  });
  if (!proposal) {
    throw proposalError(404, 'NOT_FOUND', 'Proposal not found.');
  }

  if (proposal.status === 'applied') {
    throw proposalError(
      400,
      'PROPOSAL_ALREADY_APPLIED',
      'This proposal has already been applied.'
    );
  }
  if (proposal.status !== 'cancelled') {
    proposal.status = 'cancelled';
    await proposal.save();
  }

  return { proposal: formatProposal(proposal) };
}

function formatProposal(doc) {
  return {
    proposalId: String(doc._id),
    before: doc.before,
    after: doc.after,
    status: doc.status,
    expiresAt: doc.expiresAt ? new Date(doc.expiresAt).toISOString() : null,
  };
}
