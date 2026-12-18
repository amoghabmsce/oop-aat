import { analyticsRepo } from '../repositories/analyticsRepo.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/response.js';

export const analyticsController = {
  list: asyncHandler(async (req, res) => {
    const data = await analyticsRepo.listAll();
    return sendSuccess(res, data, 200);
  }),

  getById: asyncHandler(async (req, res) => {
    const insight = await analyticsRepo.getById(req.params.id);
    if (!insight) throw new AppError(404, 'NOT_FOUND', 'Analytics insight not found.');
    return sendSuccess(res, insight, 200);
  }),
};
