import { queriesRepo } from '../repositories/queriesRepo.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/response.js';

export const queriesController = {
  list: asyncHandler(async (req, res) => {
    const rows = await queriesRepo.listAll();
    return sendSuccess(res, rows, 200);
  }),

  getById: asyncHandler(async (req, res) => {
    const item = await queriesRepo.getById(req.params.id);
    if (!item) throw new AppError(404, 'NOT_FOUND', 'Example query not found.');
    return sendSuccess(res, item, 200);
  }),
};
