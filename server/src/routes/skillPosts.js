import express from 'express';
import { skillPostController } from '../controllers/skillPostController.js';

const router = express.Router();

router.get('/', skillPostController.list);
router.get('/:id', skillPostController.getById);
router.post('/', skillPostController.create);
router.put('/:id', skillPostController.update);
router.patch('/:id', skillPostController.update);
router.put('/:id/skills', skillPostController.replaceSkills);
router.delete('/:id', skillPostController.remove);

export default router;
