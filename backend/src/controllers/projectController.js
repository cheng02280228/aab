import Project from '../models/Project.js';
import Activity from '../models/Activity.js';
import User from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { broadcastToProject } from '../utils/websocket.js';

export const getProjects = (req, res, next) => {
  try {
    const projects = Project.findByUser(req.userId);
    res.json({ projects });
  } catch (error) {
    next(error);
  }
};

export const getProject = (req, res, next) => {
  try {
    const project = Project.findById(req.params.id);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    if (!Project.isUserMember(project.id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    res.json({ project });
  } catch (error) {
    next(error);
  }
};

export const createProject = (req, res, next) => {
  try {
    const { name, description, color } = req.body;

    const project = Project.create({
      name,
      description,
      color,
      ownerId: req.userId
    });

    Activity.create({
      type: 'created',
      entityType: 'project',
      entityId: project.id,
      userId: req.userId,
      details: { name }
    });

    res.status(201).json({ project });
  } catch (error) {
    next(error);
  }
};

export const updateProject = (req, res, next) => {
  try {
    const project = Project.findById(req.params.id);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    if (project.owner_id !== req.userId) {
      throw new AppError('Only the project owner can update the project', 403);
    }

    const updatedProject = Project.update(req.params.id, req.body);

    Activity.create({
      type: 'updated',
      entityType: 'project',
      entityId: project.id,
      userId: req.userId,
      details: { changes: req.body }
    });

    broadcastToProject(project.id, {
      type: 'PROJECT_UPDATED',
      project: updatedProject
    });

    res.json({ project: updatedProject });
  } catch (error) {
    next(error);
  }
};

export const deleteProject = (req, res, next) => {
  try {
    const project = Project.findById(req.params.id);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    if (project.owner_id !== req.userId) {
      throw new AppError('Only the project owner can delete the project', 403);
    }

    Project.delete(req.params.id);

    broadcastToProject(project.id, {
      type: 'PROJECT_DELETED',
      projectId: project.id
    });

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const getMembers = (req, res, next) => {
  try {
    const project = Project.findById(req.params.id);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    if (!Project.isUserMember(project.id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    const members = Project.getMembers(req.params.id);
    res.json({ members });
  } catch (error) {
    next(error);
  }
};

export const addMember = (req, res, next) => {
  try {
    const { email, role } = req.body;

    const project = Project.findById(req.params.id);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    if (project.owner_id !== req.userId) {
      throw new AppError('Only the project owner can add members', 403);
    }

    const user = User.findByEmail(email);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const members = Project.addMember(project.id, user.id, role);

    Activity.create({
      type: 'member_added',
      entityType: 'project',
      entityId: project.id,
      userId: req.userId,
      details: { memberEmail: email }
    });

    broadcastToProject(project.id, {
      type: 'MEMBER_ADDED',
      members
    });

    res.json({ members });
  } catch (error) {
    next(error);
  }
};

export const removeMember = (req, res, next) => {
  try {
    const { memberId } = req.params;

    const project = Project.findById(req.params.id);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    if (project.owner_id !== req.userId) {
      throw new AppError('Only the project owner can remove members', 403);
    }

    Project.removeMember(project.id, memberId);
    const members = Project.getMembers(project.id);

    broadcastToProject(project.id, {
      type: 'MEMBER_REMOVED',
      memberId,
      members
    });

    res.json({ members });
  } catch (error) {
    next(error);
  }
};

export const getActivities = (req, res, next) => {
  try {
    const project = Project.findById(req.params.id);
    if (!project) {
      throw new AppError('Project not found', 404);
    }

    if (!Project.isUserMember(project.id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    const activities = Activity.findByProject(project.id);
    res.json({ activities });
  } catch (error) {
    next(error);
  }
};
