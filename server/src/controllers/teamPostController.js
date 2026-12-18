import { teamPostRepo } from '../repositories/teamPostRepo.js';
import { AppError, asyncHandler, parseId, requireNonEmptyString, sendSuccess } from '../utils/response.js';

const VALID_STATUS = new Set(['open', 'closed']);

function validateDate(val, field) {
  const str = requireNonEmptyString(val, field, 10, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    throw new AppError(400, 'VALIDATION_ERROR', `${field} must be YYYY-MM-DD.`, field);
  }
  return str;
}

function validateSkillIds(raw) {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'skill_ids must be an array.', 'skill_ids');
  }
  return [...new Set(raw.map((id) => parseId(id, 'skill_id')))];
}

function validateTeamBody(body = {}, isCreate = true) {
  const host_id = isCreate ? parseId(body.host_id, 'host_id') : undefined;
  const title = requireNonEmptyString(body.title, 'title', 3, 150);
  const event_name = requireNonEmptyString(body.event_name, 'event_name', 2, 150);
  const event_date = validateDate(body.event_date, 'event_date');
  const apply_by = validateDate(body.apply_by, 'apply_by');
  if (apply_by > event_date) {
    throw new AppError(400, 'VALIDATION_ERROR', 'apply_by must be on or before event_date.', 'apply_by');
  }
  const event_location =
    typeof body.event_location === 'string' ? body.event_location.trim().slice(0, 160) : '';
  const description = requireNonEmptyString(body.description, 'description', 10, 5000);
  const team_size = Number(body.team_size);
  if (!Number.isInteger(team_size) || team_size < 2 || team_size > 10) {
    throw new AppError(400, 'VALIDATION_ERROR', 'team_size must be between 2 and 10.', 'team_size');
  }
  const status = body.status ? String(body.status) : 'open';
  if (!VALID_STATUS.has(status)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'status must be open or closed.', 'status');
  }
  const skill_ids = isCreate ? validateSkillIds(body.skill_ids) : undefined;
  return {
    host_id,
    title,
    event_name,
    event_date,
    event_location,
    description,
    team_size,
    apply_by,
    status,
    skill_ids,
  };
}

export const teamPostController = {
  list: asyncHandler(async (req, res) => {
    const result = await teamPostRepo.list(req.query);
    return sendSuccess(res, result.items, 200, result.sqlMeta, { pagination: result.pagination });
  }),

  getById: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'team_post_id');
    const result = await teamPostRepo.getById(id);
    if (!result.item) throw new AppError(404, 'NOT_FOUND', 'Team post not found.');
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  create: asyncHandler(async (req, res) => {
    const payload = validateTeamBody(req.body, true);
    const result = await teamPostRepo.create(payload);
    return sendSuccess(res, result.item, 201, result.sqlMeta);
  }),

  update: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'team_post_id');
    const payload = validateTeamBody(req.body, false);
    const result = await teamPostRepo.update(id, payload);
    if (!result.item) throw new AppError(404, 'NOT_FOUND', 'Team post not found.');
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  replaceSkills: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'team_post_id');
    const existing = await teamPostRepo.getById(id);
    if (!existing.item) throw new AppError(404, 'NOT_FOUND', 'Team post not found.');
    const skillIds = validateSkillIds(req.body?.skill_ids);
    const result = await teamPostRepo.replaceSkills(id, skillIds);
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  remove: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'team_post_id');
    const result = await teamPostRepo.remove(id);
    if (!result.deleted) throw new AppError(404, 'NOT_FOUND', 'Team post not found.');
    return sendSuccess(res, { deleted: true }, 200, result.sqlMeta);
  }),
};
