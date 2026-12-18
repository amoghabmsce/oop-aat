import { dashboardRepo } from '../repositories/dashboardRepo.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const dashboardController = {
  getSummary: asyncHandler(async (req, res) => {
    const result = await dashboardRepo.getSummary();
    return sendSuccess(
      res,
      {
        counts: result.counts,
        newestSkillPosts: result.newestSkillPosts,
        newestTeamPosts: result.newestTeamPosts,
      },
      200,
      result.sqlMeta
    );
  }),
};
