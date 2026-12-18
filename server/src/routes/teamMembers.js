import express from 'express';
import { teamMemberController } from '../controllers/teamMemberController.js';

const router = express.Router();

router.get('/', teamMemberController.list);
router.post('/', teamMemberController.apply);
router.patch('/status', teamMemberController.updateStatus);
router.delete('/:teamPostId/:studentId', teamMemberController.remove);
router.delete('/', teamMemberController.remove);

export default router;
