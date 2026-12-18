import express from 'express';
import { teamPostController } from '../controllers/teamPostController.js';

const router = express.Router();

router.get('/', teamPostController.list);
router.get('/:id', teamPostController.getById);
router.post('/', teamPostController.create);
router.put('/:id', teamPostController.update);
router.patch('/:id', teamPostController.update);
router.put('/:id/skills', teamPostController.replaceSkills);
router.delete('/:id', teamPostController.remove);

export default router;
