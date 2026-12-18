import { teamMemberRepo } from '../repositories/teamMemberRepo.js';
import { AppError, asyncHandler, parseId, sendSuccess } from '../utils/response.js';

export const teamMemberController = {
  list: asyncHandler(async (req, res) => {
    const result = await teamMemberRepo.list(req.query);
    return sendSuccess(res, result.items, 200, result.sqlMeta);
  }),

  apply: asyncHandler(async (req, res) => {
    const team_post_id = parseId(req.body?.team_post_id, 'team_post_id');
    const student_id = parseId(req.body?.student_id, 'student_id');
    const result = await teamMemberRepo.apply({ team_post_id, student_id });
    return sendSuccess(res, result.item, 201, result.sqlMeta);
  }),

  updateStatus: asyncHandler(async (req, res) => {
    const team_post_id = parseId(req.body?.team_post_id, 'team_post_id');
    const student_id = parseId(req.body?.student_id, 'student_id');
    const action = String(req.body?.action || req.body?.status || '');

    if (action === 'admit' || action === 'member') {
      const result = await teamMemberRepo.admit({ team_post_id, student_id });
      return sendSuccess(res, result.item, 200, result.sqlMeta);
    }
    if (action === 'decline' || action === 'declined') {
      const result = await teamMemberRepo.decline({ team_post_id, student_id });
      return sendSuccess(res, result.item, 200, result.sqlMeta);
    }
    throw new AppError(400, 'VALIDATION_ERROR', 'action must be admit or decline.', 'action');
  }),

  remove: asyncHandler(async (req, res) => {
    const team_post_id = parseId(req.params.teamPostId || req.body?.team_post_id, 'team_post_id');
    const student_id = parseId(req.params.studentId || req.body?.student_id, 'student_id');
    const result = await teamMemberRepo.remove({ team_post_id, student_id });
    if (!result.deleted) throw new AppError(404, 'NOT_FOUND', 'Team member record not found.');
    return sendSuccess(res, { deleted: true }, 200, result.sqlMeta);
  }),
};
