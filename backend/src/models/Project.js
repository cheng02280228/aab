import db from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

class Project {
  static findById(id) {
    const project = db.prepare(`
      SELECT p.*, u.name as owner_name, u.email as owner_email
      FROM projects p
      JOIN users u ON p.owner_id = u.id
      WHERE p.id = ?
    `).get(id);

    if (project) {
      project.members = this.getMembers(id);
      project.taskCount = this.getTaskCount(id);
    }

    return project;
  }

  static findByUser(userId) {
    const projects = db.prepare(`
      SELECT DISTINCT p.*, u.name as owner_name
      FROM projects p
      JOIN users u ON p.owner_id = u.id
      LEFT JOIN project_members pm ON p.id = pm.project_id
      WHERE p.owner_id = ? OR pm.user_id = ?
      ORDER BY p.updated_at DESC
    `).all(userId, userId);

    return projects.map(p => ({
      ...p,
      taskCount: this.getTaskCount(p.id),
      memberCount: this.getMemberCount(p.id)
    }));
  }

  static create({ name, description, color, ownerId }) {
    const id = uuidv4();

    const stmt = db.prepare(`
      INSERT INTO projects (id, name, description, color, owner_id)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(id, name, description || null, color || '#6366f1', ownerId);

    // Add owner as a member with 'owner' role
    const memberStmt = db.prepare(`
      INSERT INTO project_members (id, project_id, user_id, role)
      VALUES (?, ?, ?, 'owner')
    `);
    memberStmt.run(uuidv4(), id, ownerId);

    return this.findById(id);
  }

  static update(id, data) {
    const allowedFields = ['name', 'description', 'color'];
    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(data[field]);
      }
    }

    if (updates.length === 0) return this.findById(id);

    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const stmt = db.prepare(`
      UPDATE projects SET ${updates.join(', ')} WHERE id = ?
    `);
    stmt.run(...values);

    return this.findById(id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM projects WHERE id = ?');
    return stmt.run(id);
  }

  static getMembers(projectId) {
    return db.prepare(`
      SELECT u.id, u.name, u.email, u.avatar, pm.role, pm.joined_at
      FROM project_members pm
      JOIN users u ON pm.user_id = u.id
      WHERE pm.project_id = ?
    `).all(projectId);
  }

  static getMemberCount(projectId) {
    const result = db.prepare(`
      SELECT COUNT(*) as count FROM project_members WHERE project_id = ?
    `).get(projectId);
    return result.count;
  }

  static getTaskCount(projectId) {
    const result = db.prepare(`
      SELECT COUNT(*) as count FROM tasks WHERE project_id = ?
    `).get(projectId);
    return result.count;
  }

  static addMember(projectId, userId, role = 'member') {
    const existing = db.prepare(`
      SELECT * FROM project_members WHERE project_id = ? AND user_id = ?
    `).get(projectId, userId);

    if (existing) {
      throw new Error('User is already a member of this project');
    }

    const stmt = db.prepare(`
      INSERT INTO project_members (id, project_id, user_id, role)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(uuidv4(), projectId, userId, role);

    return this.getMembers(projectId);
  }

  static removeMember(projectId, userId) {
    const project = this.findById(projectId);
    if (project.owner_id === userId) {
      throw new Error('Cannot remove the project owner');
    }

    const stmt = db.prepare(`
      DELETE FROM project_members WHERE project_id = ? AND user_id = ?
    `);
    return stmt.run(projectId, userId);
  }

  static isUserMember(projectId, userId) {
    const result = db.prepare(`
      SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?
    `).get(projectId, userId);
    return !!result;
  }
}

export default Project;
