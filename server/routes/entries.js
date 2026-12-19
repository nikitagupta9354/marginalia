import { Router } from 'express';
import mongoose from 'mongoose';
import { protect } from '../middleware/auth.js';
import { ApiError } from '../utils/http.js';
import * as c from '../controllers/entryController.js';

const router = Router();

router.use(protect);

const checkId = (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : next(new ApiError(404, 'NOT_FOUND'));
router.param('id', checkId);
router.param('marginId', checkId);

router.get('/', c.listEntries);
router.post('/', c.createEntry);

router.get('/return', c.todayReturn);
router.post('/return/another', c.anotherReturn);
router.get('/stats', c.stats);
router.get('/export', c.exportEntries);

router.patch('/:id', c.updateEntry);
router.delete('/:id', c.deleteEntry);
router.post('/:id/margins', c.addMargin);
router.delete('/:id/margins/:marginId', c.deleteMargin);

export default router;
