import { Router } from 'express';
import * as labelController from '../controllers/labelController.js';
import { authenticate } from '../middleware/auth.js';
import { labelValidation, validate } from '../middleware/validation.js';

const router = Router();

router.use(authenticate);

router.get('/', labelController.getLabels);
router.post('/', labelValidation.create, validate, labelController.createLabel);
router.put('/:id', labelController.updateLabel);
router.delete('/:id', labelController.deleteLabel);

export default router;
