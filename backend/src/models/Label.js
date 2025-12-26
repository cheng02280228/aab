import db from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

class Label {
  static findById(id) {
    return db.prepare('SELECT * FROM labels WHERE id = ?').get(id);
  }

  static findByProject(projectId) {
    return db.prepare('SELECT * FROM labels WHERE project_id = ? ORDER BY name').all(projectId);
  }

  static create({ name, color, projectId }) {
    const id = uuidv4();
    const stmt = db.prepare(`
      INSERT INTO labels (id, name, color, project_id)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(id, name, color || '#6b7280', projectId);
    return this.findById(id);
  }

  static update(id, data) {
    const allowedFields = ['name', 'color'];
    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      if (data[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(data[field]);
      }
    }

    if (updates.length === 0) return this.findById(id);

    values.push(id);
    const stmt = db.prepare(`UPDATE labels SET ${updates.join(', ')} WHERE id = ?`);
    stmt.run(...values);

    return this.findById(id);
  }

  static delete(id) {
    const stmt = db.prepare('DELETE FROM labels WHERE id = ?');
    return stmt.run(id);
  }
}

export default Label;
