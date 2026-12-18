import express from 'express';
import { createLookupController } from '../controllers/lookupController.js';

export function createLookupRouter(key, label) {
  const router = express.Router();
  const ctrl = createLookupController(key, label);

  router.get('/', ctrl.list);
  router.get('/:id', ctrl.getById);
  router.post('/', ctrl.create);
  router.put('/:id', ctrl.update);
  router.patch('/:id', ctrl.update);
  router.delete('/:id', ctrl.remove);

  return router;
}
