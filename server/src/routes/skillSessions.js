import express from 'express';
import { skillSessionController } from '../controllers/skillSessionController.js';

const router = express.Router();

router.get('/', skillSessionController.list);
router.get('/:id', skillSessionController.getById);
router.post('/', skillSessionController.create);
router.put('/:id', skillSessionController.update);
router.patch('/:id', skillSessionController.update);
router.delete('/:id', skillSessionController.remove);

export default router;
