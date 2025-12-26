import db from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

class Task {
  static findById(id) {
    const task = db.prepare(`
      SELECT t.*,
        u1.name as assignee_name, u1.email as assignee_email,
        u2.name as creator_name, u2.email as creator_email,
        p.name as project_name
      FROM tasks t
      LEFT JOIN users u1 ON t.assignee_id = u1.id
      JOIN users u2 ON t.creator_id = u2.id
      JOIN projects p ON t.project_id = p.id
      WHERE t.id = ?
    `).get(id);

    if (task) {
      task.labels = this.getLabels(id);
      task.comments = this.getComments(id);
    }

    return task;
  }

  static findByProject(projectId, filters = {}) {
    let query = `
      SELECT t.*,
        u1.name as assignee_name, u1.email as assignee_email,
        u2.name as creator_name
      FROM tasks t
      LEFT JOIN users u1 ON t.assignee_id = u1.id
      JOIN users u2 ON t.creator_id = u2.id
      WHERE t.project_id = ?
    `;
    const params = [projectId];

    if (filters.status) {
      query += ' AND t.status = ?';
      params.push(filters.status);
    }

    if (filters.priority) {
      query += ' AND t.priority = ?';
      params.push(filters.priority);
    }

    if (filters.assignee_id) {
      query += ' AND t.assignee_id = ?';
      params.push(filters.assignee_id);
    }

    query += ' ORDER BY t.position ASC, t.created_at DESC';

    const tasks = db.prepare(query).all(...params);
    return tasks.map(task => ({
      ...task,
      labels: this.getLabels(task.id)
    }));
  }

  static findByUser(userId, filters = {}) {
    let query = `
      SELECT t.*,
        p.name as project_name, p.color as project_color,
        u.name as creator_name
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      JOIN users u ON t.creator_id = u.id
      WHERE t.assignee_id = ?
    `;
    const params = [userId];

    if (filters.status) {
      query += ' AND t.status = ?';
      params.push(filters.status);
    }

    if (filters.due_date) {
      query += ' AND DATE(t.due_date) = DATE(?)';
      params.push(filters.due_date);
    }

    query += ' ORDER BY t.due_date ASC NULLS LAST, t.priority DESC';

    const tasks = db.prepare(query).all(...params);
    return tasks.map(task => ({
      ...task,
      labels: this.getLabels(task.id)
    }));
  }

  static create({ title, description, status, priority, dueDate, projectId, assigneeId, creatorId }) {
    const id = uuidv4();

    // Get max position for the project
    const maxPos = db.prepare(`
      SELECT COALESCE(MAX(position), -1) as max FROM tasks WHERE project_id = ?
    `).get(projectId);

    const stmt = db.prepare(`
      INSERT INTO tasks (id, title, description, status, priority, due_date, project_id, assignee_id, creator_id, position)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      title,
      description || null,
      status || 'todo',
      priority || 'medium',
      dueDate || null,
      projectId,
      assigneeId || null,
      creatorId,
      maxPos.max + 1
    );

    return this.findById(id);
  }

  static update(id, data) {
    const allowedFields = ['title', 'description', 'status', 'priority', 'due_date', 'assignee_id', 'position'];
    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      const camelField = field.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
      if (data[field] !== undefined || data[camelField] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(data[field] ?? data[camelField]);
      }
    }

    if (updates.length === 0) return this.findById(id);

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const stmt = db.prepare(`
      UPDATE tasks SET ${updates.join(', ')} WHERE id = ?
    `);
    stmt.run(...values);

    return this.findById(id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM tasks WHERE id = ?');
    return stmt.run(id);
  }

  static getLabels(taskId) {
    return db.prepare(`
      SELECT l.* FROM labels l
      JOIN task_labels tl ON l.id = tl.label_id
      WHERE tl.task_id = ?
    `).all(taskId);
  }

  static addLabel(taskId, labelId) {
    const stmt = db.prepare(`
      INSERT OR IGNORE INTO task_labels (task_id, label_id) VALUES (?, ?)
    `);
    return stmt.run(taskId, labelId);
  }

  static removeLabel(taskId, labelId) {
    const stmt = db.prepare(`
      DELETE FROM task_labels WHERE task_id = ? AND label_id = ?
    `);
    return stmt.run(taskId, labelId);
  }

  static getComments(taskId) {
    return db.prepare(`
      SELECT c.*, u.name as user_name, u.avatar as user_avatar
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.task_id = ?
      ORDER BY c.created_at ASC
    `).all(taskId);
  }

  static addComment(taskId, userId, content) {
    const id = uuidv4();
    const stmt = db.prepare(`
      INSERT INTO comments (id, content, task_id, user_id)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(id, content, taskId, userId);

    return db.prepare(`
      SELECT c.*, u.name as user_name, u.avatar as user_avatar
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.id = ?
    `).get(id);
  }

  static updatePositions(taskUpdates) {
    const stmt = db.prepare(`
      UPDATE tasks SET position = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);

    const updateMany = db.transaction((updates) => {
      for (const update of updates) {
        stmt.run(update.position, update.status, update.id);
      }
    });

    updateMany(taskUpdates);
  }

  static getOverdueTasks(userId) {
    return db.prepare(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      WHERE t.assignee_id = ?
        AND t.status != 'completed'
        AND t.due_date < DATE('now')
      ORDER BY t.due_date ASC
    `).all(userId);
  }

  static getUpcomingTasks(userId, days = 7) {
    return db.prepare(`
      SELECT t.*, p.name as project_name, p.color as project_color
      FROM tasks t
      JOIN projects p ON t.project_id = p.id
      WHERE t.assignee_id = ?
        AND t.status != 'completed'
        AND t.due_date BETWEEN DATE('now') AND DATE('now', '+' || ? || ' days')
      ORDER BY t.due_date ASC
    `).all(userId, days);
  }
}

export default Task;
