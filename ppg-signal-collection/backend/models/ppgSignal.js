const { v4: uuidv4 } = require('uuid');
const { SIGNAL_CONSTANTS, VALIDATION } = require('../../shared/constants');

/**
 * PPG Signal Model
 * Represents a photoplethysmography signal capture
 */

class PPGSignal {
  constructor(data) {
    this.id = data.id || uuidv4();
    this.timestamp = data.timestamp || new Date().toISOString();
    this.rawSignal = data.rawSignal || [];
    this.processedSignal = data.processedSignal || [];
    this.heartRate = data.heartRate || null;
    this.quality = data.quality || 0;
    this.duration = data.duration || 0;
    this.sampleRate = data.sampleRate || SIGNAL_CONSTANTS.SAMPLE_RATE;
    this.metadata = data.metadata || {};
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  /**
   * Validate signal data
   */
  validate() {
    const errors = [];

    // Check if raw signal exists and has data
    if (!this.rawSignal || !Array.isArray(this.rawSignal)) {
      errors.push('Raw signal must be an array');
    }

    // Check signal length
    if (this.rawSignal.length < VALIDATION.MIN_SIGNAL_LENGTH) {
      errors.push(`Signal too short. Minimum ${VALIDATION.MIN_SIGNAL_LENGTH} samples required`);
    }

    if (this.rawSignal.length > VALIDATION.MAX_SIGNAL_LENGTH) {
      errors.push(`Signal too long. Maximum ${VALIDATION.MAX_SIGNAL_LENGTH} samples allowed`);
    }

    // Check signal quality
    if (this.quality < SIGNAL_CONSTANTS.MIN_SIGNAL_QUALITY) {
      errors.push(`Signal quality too low. Minimum ${SIGNAL_CONSTANTS.MIN_SIGNAL_QUALITY} required`);
    }

    // Check heart rate bounds (if calculated)
    if (this.heartRate !== null) {
      if (this.heartRate < SIGNAL_CONSTANTS.MIN_HR || this.heartRate > SIGNAL_CONSTANTS.MAX_HR) {
        errors.push(`Heart rate out of valid range (${SIGNAL_CONSTANTS.MIN_HR}-${SIGNAL_CONSTANTS.MAX_HR} BPM)`);
      }
    }

    // Check sample rate
    if (this.sampleRate <= 0) {
      errors.push('Sample rate must be positive');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Convert to JSON object for storage/transmission
   */
  toJSON() {
    return {
      id: this.id,
      timestamp: this.timestamp,
      rawSignal: this.rawSignal,
      processedSignal: this.processedSignal,
      heartRate: this.heartRate,
      quality: this.quality,
      duration: this.duration,
      sampleRate: this.sampleRate,
      metadata: this.metadata,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  /**
   * Create signal from JSON data
   */
  static fromJSON(json) {
    return new PPGSignal(json);
  }

  /**
   * Get signal summary (without raw data)
   */
  getSummary() {
    return {
      id: this.id,
      timestamp: this.timestamp,
      heartRate: this.heartRate,
      quality: this.quality,
      duration: this.duration,
      sampleRate: this.sampleRate,
      sampleCount: this.rawSignal.length,
      metadata: this.metadata,
    };
  }

  /**
   * Calculate signal statistics
   */
  getStatistics() {
    if (!this.rawSignal || this.rawSignal.length === 0) {
      return null;
    }

    const signal = this.rawSignal;
    const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length;
    const variance = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length;
    const stdDev = Math.sqrt(variance);
    const min = Math.min(...signal);
    const max = Math.max(...signal);

    return {
      mean: mean.toFixed(2),
      stdDev: stdDev.toFixed(2),
      min,
      max,
      range: max - min,
      sampleCount: signal.length,
    };
  }
}

module.exports = PPGSignal;
