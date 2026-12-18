import express from 'express';
import { analyticsController } from '../controllers/analyticsController.js';

const router = express.Router();

router.get('/', analyticsController.list);
router.get('/:id', analyticsController.getById);

export default router;
