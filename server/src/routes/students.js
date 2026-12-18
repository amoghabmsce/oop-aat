import express from 'express';
import { studentController } from '../controllers/studentController.js';

const router = express.Router();

router.get('/', studentController.list);
router.get('/:id', studentController.getById);
router.post('/', studentController.create);
router.put('/:id', studentController.update);
router.patch('/:id', studentController.update);
router.delete('/:id', studentController.remove);

export default router;
