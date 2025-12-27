const fs = require('fs');
const path = require('path');

/**
 * Simple JSON-based database configuration
 * Can be easily upgraded to SQLite or other databases
 */

class Database {
  constructor() {
    this.dataDir = path.join(__dirname, '../data');
    this.dbPath = path.join(this.dataDir, 'signals.json');
    this.init();
  }

  /**
   * Initialize database file if it doesn't exist
   */
  init() {
    // Create data directory if it doesn't exist
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }

    // Create database file if it doesn't exist
    if (!fs.existsSync(this.dbPath)) {
      this.write({ signals: [], metadata: { created: new Date().toISOString() } });
    }
  }

  /**
   * Read data from database
   */
  read() {
    try {
      const data = fs.readFileSync(this.dbPath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error reading database:', error);
      return { signals: [], metadata: {} };
    }
  }

  /**
   * Write data to database
   */
  write(data) {
    try {
      fs.writeFileSync(this.dbPath, JSON.stringify(data, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error('Error writing to database:', error);
      return false;
    }
  }

  /**
   * Get all signals
   */
  getAllSignals() {
    const data = this.read();
    return data.signals || [];
  }

  /**
   * Get signal by ID
   */
  getSignalById(id) {
    const signals = this.getAllSignals();
    return signals.find(signal => signal.id === id);
  }

  /**
   * Add new signal
   */
  addSignal(signal) {
    const data = this.read();
    data.signals.push(signal);
    return this.write(data);
  }

  /**
   * Update signal
   */
  updateSignal(id, updates) {
    const data = this.read();
    const index = data.signals.findIndex(signal => signal.id === id);

    if (index !== -1) {
      data.signals[index] = { ...data.signals[index], ...updates, updatedAt: new Date().toISOString() };
      return this.write(data) ? data.signals[index] : null;
    }

    return null;
  }

  /**
   * Delete signal
   */
  deleteSignal(id) {
    const data = this.read();
    const initialLength = data.signals.length;
    data.signals = data.signals.filter(signal => signal.id !== id);

    if (data.signals.length < initialLength) {
      return this.write(data);
    }

    return false;
  }

  /**
   * Get signals with filters
   */
  getSignalsWithFilter(filter = {}) {
    let signals = this.getAllSignals();

    // Filter by date range
    if (filter.startDate) {
      signals = signals.filter(s => new Date(s.timestamp) >= new Date(filter.startDate));
    }
    if (filter.endDate) {
      signals = signals.filter(s => new Date(s.timestamp) <= new Date(filter.endDate));
    }

    // Filter by quality
    if (filter.minQuality) {
      signals = signals.filter(s => s.quality >= filter.minQuality);
    }

    // Sort by timestamp (newest first)
    signals.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Limit results
    if (filter.limit) {
      signals = signals.slice(0, filter.limit);
    }

    return signals;
  }

  /**
   * Get statistics
   */
  getStats() {
    const signals = this.getAllSignals();

    if (signals.length === 0) {
      return {
        total: 0,
        avgHeartRate: 0,
        avgQuality: 0,
      };
    }

    const totalHeartRate = signals.reduce((sum, s) => sum + (s.heartRate || 0), 0);
    const totalQuality = signals.reduce((sum, s) => sum + (s.quality || 0), 0);

    return {
      total: signals.length,
      avgHeartRate: (totalHeartRate / signals.length).toFixed(2),
      avgQuality: (totalQuality / signals.length).toFixed(3),
      latest: signals[signals.length - 1],
      oldest: signals[0],
    };
  }
}

module.exports = new Database();
