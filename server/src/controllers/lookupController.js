import { createLookupRepo } from '../repositories/lookupRepo.js';
import { AppError, asyncHandler, parseId, requireNonEmptyString, sendSuccess } from '../utils/response.js';

export function createLookupController(key, label) {
  const repo = createLookupRepo(key);

  return {
    list: asyncHandler(async (req, res) => {
      const result = await repo.list(req.query);
      return sendSuccess(res, result.items, 200, result.sqlMeta, { pagination: result.pagination });
    }),

    getById: asyncHandler(async (req, res) => {
      const id = parseId(req.params.id, `${label} ID`);
      const result = await repo.getById(id);
      if (!result.item) throw new AppError(404, 'NOT_FOUND', `${label} not found.`);
      return sendSuccess(res, result.item, 200, result.sqlMeta);
    }),

    create: asyncHandler(async (req, res) => {
      const name = requireNonEmptyString(req.body?.name, 'name', 2, 100);
      const result = await repo.create({ name });
      return sendSuccess(res, result.item, 201, result.sqlMeta);
    }),

    update: asyncHandler(async (req, res) => {
      const id = parseId(req.params.id, `${label} ID`);
      const name = requireNonEmptyString(req.body?.name, 'name', 2, 100);
      const result = await repo.update(id, { name });
      if (!result.item) throw new AppError(404, 'NOT_FOUND', `${label} not found.`);
      return sendSuccess(res, result.item, 200, result.sqlMeta);
    }),

    remove: asyncHandler(async (req, res) => {
      const id = parseId(req.params.id, `${label} ID`);
      const result = await repo.remove(id);
      if (!result.deleted) throw new AppError(404, 'NOT_FOUND', `${label} not found.`);
      return sendSuccess(res, { deleted: true }, 200, result.sqlMeta);
    }),
  };
}
