import express from 'express';
import { skillRequestController } from '../controllers/skillRequestController.js';

const router = express.Router();

router.get('/', skillRequestController.list);
router.get('/:id', skillRequestController.getById);
router.post('/', skillRequestController.create);
router.put('/:id', skillRequestController.update);
router.patch('/:id/status', skillRequestController.updateStatus);
router.delete('/:id', skillRequestController.remove);

export default router;
