const { body, param, query, validationResult } = require('express-validator');
const { VALIDATION, SIGNAL_CONSTANTS } = require('../../shared/constants');

/**
 * Validation middleware for API requests
 */

/**
 * Handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map(err => ({
        field: err.param,
        message: err.msg,
      })),
    });
  }
  next();
};

/**
 * Validate signal data submission
 */
const validateSignalSubmission = [
  body('rawSignal')
    .isArray()
    .withMessage('Raw signal must be an array'),
  body('rawSignal')
    .custom((value) => {
      if (value.length < VALIDATION.MIN_SIGNAL_LENGTH) {
        throw new Error(`Signal must have at least ${VALIDATION.MIN_SIGNAL_LENGTH} samples`);
      }
      if (value.length > VALIDATION.MAX_SIGNAL_LENGTH) {
        throw new Error(`Signal cannot exceed ${VALIDATION.MAX_SIGNAL_LENGTH} samples`);
      }
      return true;
    }),
  body('rawSignal.*')
    .isNumeric()
    .withMessage('All signal values must be numbers'),
  body('sampleRate')
    .optional()
    .isFloat({ min: 1, max: 120 })
    .withMessage('Sample rate must be between 1 and 120 Hz'),
  body('metadata')
    .optional()
    .isObject()
    .withMessage('Metadata must be an object'),
  handleValidationErrors,
];

/**
 * Validate signal ID parameter
 */
const validateSignalId = [
  param('id')
    .isUUID()
    .withMessage('Invalid signal ID format'),
  handleValidationErrors,
];

/**
 * Validate query parameters for signal filtering
 */
const validateSignalQuery = [
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date'),
  query('minQuality')
    .optional()
    .isFloat({ min: 0, max: 1 })
    .withMessage('Minimum quality must be between 0 and 1'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Limit must be between 1 and 1000'),
  handleValidationErrors,
];

/**
 * Validate export format
 */
const validateExportFormat = [
  query('format')
    .optional()
    .isIn(VALIDATION.ALLOWED_EXPORT_FORMATS)
    .withMessage(`Format must be one of: ${VALIDATION.ALLOWED_EXPORT_FORMATS.join(', ')}`),
  handleValidationErrors,
];

/**
 * Validate analysis request
 */
const validateAnalysisRequest = [
  body('signal')
    .isArray()
    .withMessage('Signal must be an array'),
  body('signal')
    .custom((value) => {
      if (value.length < SIGNAL_CONSTANTS.MIN_SAMPLES) {
        throw new Error(`Signal must have at least ${SIGNAL_CONSTANTS.MIN_SAMPLES} samples for analysis`);
      }
      return true;
    }),
  body('signal.*')
    .isNumeric()
    .withMessage('All signal values must be numbers'),
  body('sampleRate')
    .optional()
    .isFloat({ min: 1, max: 120 })
    .withMessage('Sample rate must be between 1 and 120 Hz'),
  handleValidationErrors,
];

module.exports = {
  validateSignalSubmission,
  validateSignalId,
  validateSignalQuery,
  validateExportFormat,
  validateAnalysisRequest,
  handleValidationErrors,
};
