import { skillSessionRepo } from '../repositories/skillSessionRepo.js';
import { AppError, asyncHandler, parseId, requireNonEmptyString, sendSuccess } from '../utils/response.js';

const VALID_STATUS = new Set(['scheduled', 'completed', 'cancelled']);

function validateDateTime(val, field) {
  const str = requireNonEmptyString(val, field, 10, 30);
  const d = new Date(str.replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) {
    throw new AppError(400, 'VALIDATION_ERROR', `${field} must be a valid date/time.`, field);
  }
  return str.replace('T', ' ').slice(0, 19);
}

export const skillSessionController = {
  list: asyncHandler(async (req, res) => {
    const result = await skillSessionRepo.list(req.query);
    return sendSuccess(res, result.items, 200, result.sqlMeta, { pagination: result.pagination });
  }),

  getById: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'session_id');
    const result = await skillSessionRepo.getById(id);
    if (!result.item) throw new AppError(404, 'NOT_FOUND', 'Skill session not found.');
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  create: asyncHandler(async (req, res) => {
    const request_id = parseId(req.body?.request_id, 'request_id');
    const start_at = validateDateTime(req.body?.start_at, 'start_at');
    const end_at = validateDateTime(req.body?.end_at, 'end_at');
    if (new Date(end_at.replace(' ', 'T')) <= new Date(start_at.replace(' ', 'T'))) {
      throw new AppError(400, 'VALIDATION_ERROR', 'end_at must be after start_at.', 'end_at');
    }
    const place = requireNonEmptyString(req.body?.place, 'place', 2, 160);
    const status = req.body?.status ? String(req.body.status) : 'scheduled';
    if (!VALID_STATUS.has(status)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid session status.', 'status');
    }
    const result = await skillSessionRepo.create({ request_id, start_at, end_at, place, status });
    return sendSuccess(res, result.item, 201, result.sqlMeta);
  }),

  update: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'session_id');
    const start_at = validateDateTime(req.body?.start_at, 'start_at');
    const end_at = validateDateTime(req.body?.end_at, 'end_at');
    if (new Date(end_at.replace(' ', 'T')) <= new Date(start_at.replace(' ', 'T'))) {
      throw new AppError(400, 'VALIDATION_ERROR', 'end_at must be after start_at.', 'end_at');
    }
    const place = requireNonEmptyString(req.body?.place, 'place', 2, 160);
    const status = req.body?.status ? String(req.body.status) : 'scheduled';
    if (!VALID_STATUS.has(status)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid session status.', 'status');
    }
    const result = await skillSessionRepo.update(id, { start_at, end_at, place, status });
    if (!result.item) throw new AppError(404, 'NOT_FOUND', 'Skill session not found.');
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  remove: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'session_id');
    const result = await skillSessionRepo.remove(id);
    if (!result.deleted) throw new AppError(404, 'NOT_FOUND', 'Skill session not found.');
    return sendSuccess(res, { deleted: true }, 200, result.sqlMeta);
  }),
};
