import db from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

class Activity {
  static create({ type, entityType, entityId, userId, details }) {
    const id = uuidv4();
    const stmt = db.prepare(`
      INSERT INTO activities (id, type, entity_type, entity_id, user_id, details)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, type, entityType, entityId, userId, JSON.stringify(details || {}));
    return this.findById(id);
  }

  static findById(id) {
    const activity = db.prepare(`
      SELECT a.*, u.name as user_name, u.avatar as user_avatar
      FROM activities a
      JOIN users u ON a.user_id = u.id
      WHERE a.id = ?
    `).get(id);

    if (activity && activity.details) {
      activity.details = JSON.parse(activity.details);
    }
    return activity;
  }

  static findByEntity(entityType, entityId, limit = 50) {
    const activities = db.prepare(`
      SELECT a.*, u.name as user_name, u.avatar as user_avatar
      FROM activities a
      JOIN users u ON a.user_id = u.id
      WHERE a.entity_type = ? AND a.entity_id = ?
      ORDER BY a.created_at DESC
      LIMIT ?
    `).all(entityType, entityId, limit);

    return activities.map(a => ({
      ...a,
      details: a.details ? JSON.parse(a.details) : {}
    }));
  }

  static findByProject(projectId, limit = 100) {
    const activities = db.prepare(`
      SELECT a.*, u.name as user_name, u.avatar as user_avatar
      FROM activities a
      JOIN users u ON a.user_id = u.id
      WHERE (a.entity_type = 'project' AND a.entity_id = ?)
         OR (a.entity_type = 'task' AND a.entity_id IN (SELECT id FROM tasks WHERE project_id = ?))
      ORDER BY a.created_at DESC
      LIMIT ?
    `).all(projectId, projectId, limit);

    return activities.map(a => ({
      ...a,
      details: a.details ? JSON.parse(a.details) : {}
    }));
  }

  static findByUser(userId, limit = 50) {
    const activities = db.prepare(`
      SELECT a.*, u.name as user_name, u.avatar as user_avatar
      FROM activities a
      JOIN users u ON a.user_id = u.id
      WHERE a.user_id = ?
      ORDER BY a.created_at DESC
      LIMIT ?
    `).all(userId, limit);

    return activities.map(a => ({
      ...a,
      details: a.details ? JSON.parse(a.details) : {}
    }));
  }
}

export default Activity;
