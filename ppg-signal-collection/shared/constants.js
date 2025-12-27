/**
 * Shared constants for PPG signal collection
 * Used by both mobile client and backend server
 */

// Signal Processing Constants
const SIGNAL_CONSTANTS = {
  SAMPLE_RATE: 30, // Hz - frames per second for video capture
  SIGNAL_DURATION: 10, // seconds - minimum duration for reliable HR calculation
  MIN_SAMPLES: 150, // minimum number of samples needed
  MAX_SAMPLES: 600, // maximum samples to store

  // Heart rate bounds (BPM)
  MIN_HR: 40,
  MAX_HR: 200,

  // Signal quality thresholds
  MIN_SIGNAL_QUALITY: 0.7,
  MIN_BRIGHTNESS: 100,
  MAX_BRIGHTNESS: 255,

  // Frequency band for PPG (Hz)
  FREQ_MIN: 0.67, // 40 BPM
  FREQ_MAX: 3.33, // 200 BPM
};

// API Endpoints
const API_ENDPOINTS = {
  BASE_URL: '/api/v1',
  SIGNALS: '/signals',
  SIGNAL_BY_ID: '/signals/:id',
  ANALYZE: '/signals/analyze',
  EXPORT: '/signals/export',
  STATS: '/signals/stats',
  HEALTH: '/health',
};

// HTTP Status Codes
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  INTERNAL_ERROR: 500,
};

// Signal Quality Levels
const SIGNAL_QUALITY = {
  EXCELLENT: 0.9,
  GOOD: 0.75,
  FAIR: 0.6,
  POOR: 0.4,
};

// Camera Configuration
const CAMERA_CONFIG = {
  VIDEO_WIDTH: 640,
  VIDEO_HEIGHT: 480,
  FACING_MODE: 'user', // 'user' for front camera, 'environment' for back
  TORCH_MODE: true, // Enable flash/torch
};

// Data Validation
const VALIDATION = {
  MAX_SIGNAL_LENGTH: 1000,
  MIN_SIGNAL_LENGTH: 50,
  MAX_METADATA_SIZE: 1024, // bytes
  ALLOWED_EXPORT_FORMATS: ['json', 'csv'],
};

// Error Messages
const ERROR_MESSAGES = {
  INVALID_SIGNAL: 'Invalid signal data provided',
  SIGNAL_TOO_SHORT: 'Signal duration too short for analysis',
  SIGNAL_TOO_LONG: 'Signal exceeds maximum length',
  POOR_QUALITY: 'Signal quality too poor for reliable analysis',
  CAMERA_ERROR: 'Failed to access camera',
  PERMISSION_DENIED: 'Camera permission denied',
  ANALYSIS_FAILED: 'Signal analysis failed',
  SERVER_ERROR: 'Server error occurred',
};

// Export for Node.js (CommonJS)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SIGNAL_CONSTANTS,
    API_ENDPOINTS,
    HTTP_STATUS,
    SIGNAL_QUALITY,
    CAMERA_CONFIG,
    VALIDATION,
    ERROR_MESSAGES,
  };
}

// Export for browser (ES6)
if (typeof window !== 'undefined') {
  window.PPG_CONSTANTS = {
    SIGNAL_CONSTANTS,
    API_ENDPOINTS,
    HTTP_STATUS,
    SIGNAL_QUALITY,
    CAMERA_CONFIG,
    VALIDATION,
    ERROR_MESSAGES,
  };
}
