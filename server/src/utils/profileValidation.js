import { DEPARTMENTS } from '../../../shared/constants/departments.js';
import { validateUsername } from '../../../shared/validators/username.js';

const EDITABLE_FIELDS = new Set([
  'fullName',
  'username',
  'pronouns',
  'cover',
  'headline',
  'bio',
  'location',
  'department',
  'yearOfStudy',
  'interests',
  'skillsITeach',
  'skillsIWantToLearn',
  'availabilityStatus',
]);

const ALLOWED_PRONOUNS = new Set([
  '',
  'she/her',
  'he/him',
  'they/them',
  'Other',
  'Prefer not to say',
]);
const ALLOWED_YEARS = new Set(['', '1st', '2nd', '3rd', '4th', 'Postgraduate']);
const ALLOWED_AVAILABILITY = new Set([
  '',
  'Open to collaborate',
  'Looking for a team',
  'Busy',
  'None',
]);
const ALLOWED_COVERS = new Set(['atlas', 'garden', 'sky']);
const TAG_FIELDS = ['interests', 'skillsITeach', 'skillsIWantToLearn'];

export const sanitizePlainText = (value) =>
  String(value ?? '')
    .replace(/<[^>]*>/g, '')
    .trim();

const validationError = (field, message) => {
  const error = new Error(message);
  error.statusCode = 400;
  error.field = field;
  return error;
};

const validateTags = (field, value) => {
  if (!Array.isArray(value) || value.length > 10) {
    throw validationError(field, 'Use up to 10 tags.');
  }
  if (value.some((tag) => typeof tag !== 'string')) {
    throw validationError(field, 'Tags must be text.');
  }

  const tags = value.map((tag) => sanitizePlainText(tag));
  if (tags.some((tag) => tag.length > 24)) {
    throw validationError(field, 'Tags cannot exceed 24 characters.');
  }

  const unique = new Map();
  for (const tag of tags) {
    if (tag && !unique.has(tag.toLowerCase())) {
      unique.set(tag.toLowerCase(), tag);
    }
  }
  return [...unique.values()];
};

export function validateProfileUpdate(body = {}, role) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw validationError('profile', 'Profile data must be an object.');
  }

  const updates = {};
  for (const field of EDITABLE_FIELDS) {
    if (!Object.hasOwn(body, field)) continue;
    if (field === 'yearOfStudy' && role && role !== 'student') continue;
    const value = body[field];

    if (TAG_FIELDS.includes(field)) {
      updates[field] = validateTags(field, value);
      continue;
    }

    if (typeof value !== 'string') {
      throw validationError(field, 'This field must be text.');
    }
    const text = sanitizePlainText(value);
    if (field === 'fullName') {
      if (text.length < 2 || text.length > 60) {
        throw validationError(field, 'Full name must be 2 to 60 characters.');
      }
      updates.name = text;
    } else if (field === 'username') {
      if (text) {
        const check = validateUsername(text);
        if (!check.valid) {
          throw validationError(field, check.message);
        }
        updates.username = check.normalized;
      } else {
        updates.username = undefined;
      }
    } else if (field === 'pronouns') {
      if (!ALLOWED_PRONOUNS.has(text)) {
        throw validationError(field, 'Choose a listed pronoun option.');
      }
      updates.pronouns = text;
    } else if (field === 'cover') {
      if (!ALLOWED_COVERS.has(text)) {
        throw validationError(field, 'Choose a listed cover.');
      }
      updates.cover = text;
    } else if (field === 'headline' && text.length > 80) {
      throw validationError(field, 'Headline cannot exceed 80 characters.');
    } else if (field === 'bio' && text.length > 300) {
      throw validationError(field, 'Bio cannot exceed 300 characters.');
    } else if (field === 'location' && text.length > 60) {
      throw validationError(field, 'Location cannot exceed 60 characters.');
    } else if (field === 'department') {
      if (!text || !DEPARTMENTS.includes(text)) {
        throw validationError(field, 'Choose a listed department.');
      }
      updates.department = text;
    } else if (field === 'yearOfStudy') {
      if (!ALLOWED_YEARS.has(text) || (role === 'student' && !text)) {
        throw validationError(field, 'Choose a listed year of study.');
      }
      updates.yearOfStudy = text || undefined;
    } else if (field === 'availabilityStatus') {
      if (!ALLOWED_AVAILABILITY.has(text)) {
        throw validationError(field, 'Choose a listed availability option.');
      }
      updates.availabilityStatus = text === 'None' ? undefined : text || undefined;
    } else {
      updates[field] = text;
    }
  }

  return updates;
}

export const profileEditableFields = [...EDITABLE_FIELDS];
