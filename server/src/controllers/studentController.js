import { studentRepo } from '../repositories/studentRepo.js';
import { AppError, asyncHandler, parseId, requireNonEmptyString, sendSuccess } from '../utils/response.js';

const VALID_YEARS = new Set(['1st', '2nd', '3rd', '4th', 'Postgraduate']);

function validateStudentBody(body = {}) {
  const department_id = parseId(body.department_id, 'department_id');
  const full_name = requireNonEmptyString(body.full_name, 'full_name', 2, 120);
  const email = requireNonEmptyString(body.email, 'email', 5, 160);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a valid email address.', 'email');
  }
  const year_of_study = String(body.year_of_study || '');
  if (!VALID_YEARS.has(year_of_study)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid year_of_study.', 'year_of_study');
  }
  const headline = typeof body.headline === 'string' ? body.headline.trim().slice(0, 200) : '';
  return { department_id, full_name, email, year_of_study, headline };
}

export const studentController = {
  list: asyncHandler(async (req, res) => {
    const result = await studentRepo.list(req.query);
    return sendSuccess(res, result.items, 200, result.sqlMeta, { pagination: result.pagination });
  }),

  getById: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'student_id');
    const result = await studentRepo.getById(id);
    if (!result.item) throw new AppError(404, 'NOT_FOUND', 'Student not found.');
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  create: asyncHandler(async (req, res) => {
    const payload = validateStudentBody(req.body);
    const result = await studentRepo.create(payload);
    return sendSuccess(res, result.item, 201, result.sqlMeta);
  }),

  update: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'student_id');
    const payload = validateStudentBody(req.body);
    const result = await studentRepo.update(id, payload);
    if (!result.item) throw new AppError(404, 'NOT_FOUND', 'Student not found.');
    return sendSuccess(res, result.item, 200, result.sqlMeta);
  }),

  remove: asyncHandler(async (req, res) => {
    const id = parseId(req.params.id, 'student_id');
    const result = await studentRepo.remove(id);
    if (!result.deleted) throw new AppError(404, 'NOT_FOUND', 'Student not found.');
    return sendSuccess(res, { deleted: true }, 200, result.sqlMeta);
  }),
};
