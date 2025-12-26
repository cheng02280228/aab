import Label from '../models/Label.js';
import Project from '../models/Project.js';
import { AppError } from '../middleware/errorHandler.js';

export const getLabels = (req, res, next) => {
  try {
    const { projectId } = req.query;

    if (!projectId) {
      throw new AppError('Project ID is required', 400);
    }

    if (!Project.isUserMember(projectId, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    const labels = Label.findByProject(projectId);
    res.json({ labels });
  } catch (error) {
    next(error);
  }
};

export const createLabel = (req, res, next) => {
  try {
    const { name, color, projectId } = req.body;

    if (!Project.isUserMember(projectId, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    const label = Label.create({ name, color, projectId });
    res.status(201).json({ label });
  } catch (error) {
    next(error);
  }
};

export const updateLabel = (req, res, next) => {
  try {
    const label = Label.findById(req.params.id);
    if (!label) {
      throw new AppError('Label not found', 404);
    }

    if (!Project.isUserMember(label.project_id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    const updatedLabel = Label.update(req.params.id, req.body);
    res.json({ label: updatedLabel });
  } catch (error) {
    next(error);
  }
};

export const deleteLabel = (req, res, next) => {
  try {
    const label = Label.findById(req.params.id);
    if (!label) {
      throw new AppError('Label not found', 404);
    }

    if (!Project.isUserMember(label.project_id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    Label.delete(req.params.id);
    res.json({ message: 'Label deleted successfully' });
  } catch (error) {
    next(error);
  }
};
