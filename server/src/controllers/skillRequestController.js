import { skillRequestRepo } from '../repositories/skillRequestRepo.js';
import { AppError, asyncHandler, parseId, sendSuccess } from '../utils/response.js';

const VALID_STATUS = new Set(['pending', 'confirmed', 'declined', 'cancelled']);

export const skillRequestController = {
  list: asyncHandler(async (req, res) => {
    const result = await skillRequestRepo.list(req.query);
    return sendSuccess(res, result.items, 200, result.sqlMeta, { pagination: result.pagination });
  }),

  getById: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'request_id');
    const result = await skillRequestRepo.getById(id);
    if (!result.item) throw new AppError(404, 'NOT_FOUND', 'Skill request not found.');
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  create: asyncHandler(async (req, res) => {
    const post_id = parseId(req.body?.post_id, 'post_id');
    const from_student_id = parseId(req.body?.from_student_id, 'from_student_id');
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 500) : '';
    const result = await skillRequestRepo.create({ post_id, from_student_id, message });
    return sendSuccess(res, result.item, 201, result.sqlMeta);
  }),

  update: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'request_id');
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 500) : '';
    const result = await skillRequestRepo.update(id, { message });
    if (!result.item) throw new AppError(404, 'NOT_FOUND', 'Skill request not found.');
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  updateStatus: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'request_id');
    const status = String(req.body?.status || '');
    if (!VALID_STATUS.has(status)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid request status.', 'status');
    }
    const result = await skillRequestRepo.updateStatus(id, status);
    if (!result.item) throw new AppError(404, 'NOT_FOUND', 'Skill request not found.');
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  remove: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'request_id');
    const result = await skillRequestRepo.remove(id);
    if (!result.deleted) throw new AppError(404, 'NOT_FOUND', 'Skill request not found.');
    return sendSuccess(res, { deleted: true }, 200, result.sqlMeta);
  }),
};
