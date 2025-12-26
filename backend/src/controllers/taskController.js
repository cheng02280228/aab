import Task from '../models/Task.js';
import Project from '../models/Project.js';
import Activity from '../models/Activity.js';
import { AppError } from '../middleware/errorHandler.js';
import { broadcastToProject } from '../utils/websocket.js';

export const getTasks = (req, res, next) => {
  try {
    const { projectId, status, priority, assignee_id } = req.query;

    if (projectId) {
      if (!Project.isUserMember(projectId, req.userId)) {
        throw new AppError('Access denied', 403);
      }
      const tasks = Task.findByProject(projectId, { status, priority, assignee_id });
      return res.json({ tasks });
    }

    const tasks = Task.findByUser(req.userId, { status });
    res.json({ tasks });
  } catch (error) {
    next(error);
  }
};

export const getTask = (req, res, next) => {
  try {
    const task = Task.findById(req.params.id);
    if (!task) {
      throw new AppError('Task not found', 404);
    }

    if (!Project.isUserMember(task.project_id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    res.json({ task });
  } catch (error) {
    next(error);
  }
};

export const createTask = (req, res, next) => {
  try {
    const { title, description, status, priority, projectId, dueDate, assigneeId } = req.body;

    if (!Project.isUserMember(projectId, req.userId)) {
      throw new AppError('Access denied to this project', 403);
    }

    const task = Task.create({
      title,
      description,
      status,
      priority,
      projectId,
      dueDate,
      assigneeId,
      creatorId: req.userId
    });

    Activity.create({
      type: 'created',
      entityType: 'task',
      entityId: task.id,
      userId: req.userId,
      details: { title, projectId }
    });

    broadcastToProject(projectId, {
      type: 'TASK_CREATED',
      task
    });

    res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
};

export const updateTask = (req, res, next) => {
  try {
    const task = Task.findById(req.params.id);
    if (!task) {
      throw new AppError('Task not found', 404);
    }

    if (!Project.isUserMember(task.project_id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    const updatedTask = Task.update(req.params.id, req.body);

    Activity.create({
      type: 'updated',
      entityType: 'task',
      entityId: task.id,
      userId: req.userId,
      details: { changes: req.body }
    });

    broadcastToProject(task.project_id, {
      type: 'TASK_UPDATED',
      task: updatedTask
    });

    res.json({ task: updatedTask });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = (req, res, next) => {
  try {
    const task = Task.findById(req.params.id);
    if (!task) {
      throw new AppError('Task not found', 404);
    }

    if (!Project.isUserMember(task.project_id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    Task.delete(req.params.id);

    Activity.create({
      type: 'deleted',
      entityType: 'task',
      entityId: task.id,
      userId: req.userId,
      details: { title: task.title }
    });

    broadcastToProject(task.project_id, {
      type: 'TASK_DELETED',
      taskId: task.id
    });

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const updatePositions = (req, res, next) => {
  try {
    const { tasks: taskUpdates } = req.body;

    if (!Array.isArray(taskUpdates) || taskUpdates.length === 0) {
      throw new AppError('Invalid task updates', 400);
    }

    // Verify access to all tasks
    const firstTask = Task.findById(taskUpdates[0].id);
    if (!firstTask || !Project.isUserMember(firstTask.project_id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    Task.updatePositions(taskUpdates);

    const updatedTasks = Task.findByProject(firstTask.project_id);

    broadcastToProject(firstTask.project_id, {
      type: 'TASKS_REORDERED',
      tasks: updatedTasks
    });

    res.json({ tasks: updatedTasks });
  } catch (error) {
    next(error);
  }
};

export const addComment = (req, res, next) => {
  try {
    const { content } = req.body;
    const task = Task.findById(req.params.id);

    if (!task) {
      throw new AppError('Task not found', 404);
    }

    if (!Project.isUserMember(task.project_id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    const comment = Task.addComment(task.id, req.userId, content);

    Activity.create({
      type: 'commented',
      entityType: 'task',
      entityId: task.id,
      userId: req.userId,
      details: { preview: content.substring(0, 100) }
    });

    broadcastToProject(task.project_id, {
      type: 'COMMENT_ADDED',
      taskId: task.id,
      comment
    });

    res.status(201).json({ comment });
  } catch (error) {
    next(error);
  }
};

export const addLabel = (req, res, next) => {
  try {
    const { labelId } = req.body;
    const task = Task.findById(req.params.id);

    if (!task) {
      throw new AppError('Task not found', 404);
    }

    if (!Project.isUserMember(task.project_id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    Task.addLabel(task.id, labelId);
    const updatedTask = Task.findById(task.id);

    broadcastToProject(task.project_id, {
      type: 'TASK_UPDATED',
      task: updatedTask
    });

    res.json({ task: updatedTask });
  } catch (error) {
    next(error);
  }
};

export const removeLabel = (req, res, next) => {
  try {
    const { labelId } = req.params;
    const task = Task.findById(req.params.id);

    if (!task) {
      throw new AppError('Task not found', 404);
    }

    if (!Project.isUserMember(task.project_id, req.userId)) {
      throw new AppError('Access denied', 403);
    }

    Task.removeLabel(task.id, labelId);
    const updatedTask = Task.findById(task.id);

    broadcastToProject(task.project_id, {
      type: 'TASK_UPDATED',
      task: updatedTask
    });

    res.json({ task: updatedTask });
  } catch (error) {
    next(error);
  }
};

export const getMyTasks = (req, res, next) => {
  try {
    const { status, due_date } = req.query;
    const tasks = Task.findByUser(req.userId, { status, due_date });
    res.json({ tasks });
  } catch (error) {
    next(error);
  }
};

export const getOverdueTasks = (req, res, next) => {
  try {
    const tasks = Task.getOverdueTasks(req.userId);
    res.json({ tasks });
  } catch (error) {
    next(error);
  }
};

export const getUpcomingTasks = (req, res, next) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const tasks = Task.getUpcomingTasks(req.userId, days);
    res.json({ tasks });
  } catch (error) {
    next(error);
  }
};
