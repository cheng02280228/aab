import { Router } from 'express';
import * as projectController from '../controllers/projectController.js';
import { authenticate } from '../middleware/auth.js';
import { projectValidation, validate } from '../middleware/validation.js';

const router = Router();

router.use(authenticate);

router.get('/', projectController.getProjects);
router.get('/:id', projectController.getProject);
router.post('/', projectValidation.create, validate, projectController.createProject);
router.put('/:id', projectValidation.update, validate, projectController.updateProject);
router.delete('/:id', projectController.deleteProject);

router.get('/:id/members', projectController.getMembers);
router.post('/:id/members', projectController.addMember);
router.delete('/:id/members/:memberId', projectController.removeMember);

router.get('/:id/activities', projectController.getActivities);

export default router;
