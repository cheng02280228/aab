import db from '../config/database.js';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

class User {
  static findById(id) {
    return db.prepare('SELECT id, email, name, avatar, created_at FROM users WHERE id = ?').get(id);
  }

  static findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  }

  static async create({ email, password, name }) {
    const id = uuidv4();
    const hashedPassword = await bcrypt.hash(password, 12);

    const stmt = db.prepare(`
      INSERT INTO users (id, email, password, name)
      VALUES (?, ?, ?, ?)
    `);

    stmt.run(id, email, hashedPassword, name);
    return this.findById(id);
  }

  static async validatePassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  static update(id, data) {
    const allowedFields = ['name', 'avatar'];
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
      UPDATE users SET ${updates.join(', ')} WHERE id = ?
    `);
    stmt.run(...values);

    return this.findById(id);
  }

  static async updatePassword(id, newPassword) {
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    const stmt = db.prepare(`
      UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    stmt.run(hashedPassword, id);
    return this.findById(id);
  }

  static getStats(userId) {
    const taskStats = db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
        SUM(CASE WHEN status = 'todo' THEN 1 ELSE 0 END) as todo
      FROM tasks
      WHERE assignee_id = ?
    `).get(userId);

    const projectCount = db.prepare(`
      SELECT COUNT(*) as count FROM project_members WHERE user_id = ?
    `).get(userId);

    return {
      tasks: taskStats,
      projects: projectCount.count
    };
  }
}

export default User;
