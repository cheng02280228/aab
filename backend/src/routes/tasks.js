import { Router } from 'express';
import * as taskController from '../controllers/taskController.js';
import { authenticate } from '../middleware/auth.js';
import { taskValidation, commentValidation, validate } from '../middleware/validation.js';

const router = Router();

router.use(authenticate);

router.get('/', taskController.getTasks);
router.get('/my', taskController.getMyTasks);
router.get('/overdue', taskController.getOverdueTasks);
router.get('/upcoming', taskController.getUpcomingTasks);
router.get('/:id', taskController.getTask);
router.post('/', taskValidation.create, validate, taskController.createTask);
router.put('/:id', taskValidation.update, validate, taskController.updateTask);
router.delete('/:id', taskController.deleteTask);

router.put('/positions/update', taskController.updatePositions);

router.post('/:id/comments', commentValidation.create, validate, taskController.addComment);
router.post('/:id/labels', taskController.addLabel);
router.delete('/:id/labels/:labelId', taskController.removeLabel);

export default router;
