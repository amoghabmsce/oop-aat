import { skillPostRepo } from '../repositories/skillPostRepo.js';
import { AppError, asyncHandler, parseId, requireNonEmptyString, sendSuccess } from '../utils/response.js';

const VALID_TYPES = new Set(['teach', 'learn']);
const VALID_STATUS = new Set(['open', 'closed']);

function validateSkillIds(raw) {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'skill_ids must be an array.', 'skill_ids');
  }
  const unique = [...new Set(raw.map((id) => parseId(id, 'skill_id')))];
  if (unique.length > 5) {
    throw new AppError(400, 'VALIDATION_ERROR', 'A skill post can have at most 5 skills.', 'skill_ids');
  }
  return unique;
}

function validatePostBody(body = {}, isCreate = true) {
  const author_id = isCreate ? parseId(body.author_id, 'author_id') : undefined;
  const category_id = parseId(body.category_id, 'category_id');
  const post_type = String(body.post_type || '');
  if (!VALID_TYPES.has(post_type)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'post_type must be teach or learn.', 'post_type');
  }
  const title = requireNonEmptyString(body.title, 'title', 3, 150);
  const description = requireNonEmptyString(body.description, 'description', 10, 5000);
  const availability = typeof body.availability === 'string' ? body.availability.trim().slice(0, 160) : '';
  const status = body.status ? String(body.status) : 'open';
  if (!VALID_STATUS.has(status)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'status must be open or closed.', 'status');
  }
  const skill_ids = isCreate ? validateSkillIds(body.skill_ids) : undefined;
  return { author_id, category_id, post_type, title, description, availability, status, skill_ids };
}

export const skillPostController = {
  list: asyncHandler(async (req, res) => {
    const result = await skillPostRepo.list(req.query);
    return sendSuccess(res, result.items, 200, result.sqlMeta, { pagination: result.pagination });
  }),

  getById: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'post_id');
    const result = await skillPostRepo.getById(id);
    if (!result.item) throw new AppError(404, 'NOT_FOUND', 'Skill post not found.');
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  create: asyncHandler(async (req, res) => {
    const payload = validatePostBody(req.body, true);
    const result = await skillPostRepo.create(payload);
    return sendSuccess(res, result.item, 201, result.sqlMeta);
  }),

  update: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'post_id');
    const payload = validatePostBody(req.body, false);
    const result = await skillPostRepo.update(id, payload);
    if (!result.item) throw new AppError(404, 'NOT_FOUND', 'Skill post not found.');
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  replaceSkills: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'post_id');
    const existing = await skillPostRepo.getById(id);
    if (!existing.item) throw new AppError(404, 'NOT_FOUND', 'Skill post not found.');
    const skillIds = validateSkillIds(req.body?.skill_ids);
    const result = await skillPostRepo.replaceSkills(id, skillIds);
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  remove: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'post_id');
    const result = await skillPostRepo.remove(id);
    if (!result.deleted) throw new AppError(404, 'NOT_FOUND', 'Skill post not found.');
    return sendSuccess(res, { deleted: true }, 200, result.sqlMeta);
  }),
};
