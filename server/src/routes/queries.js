import express from 'express';
import { queriesController } from '../controllers/queriesController.js';

const router = express.Router();

router.get('/', queriesController.list);
router.get('/:id', queriesController.getById);

export default router;
