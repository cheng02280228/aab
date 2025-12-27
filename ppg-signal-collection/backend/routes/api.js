const express = require('express');
const router = express.Router();
const PPGController = require('../controllers/ppgController');
const {
  validateSignalSubmission,
  validateSignalId,
  validateSignalQuery,
  validateExportFormat,
  validateAnalysisRequest,
} = require('../middleware/validator');

/**
 * API Routes for PPG signal collection
 * Base path: /api/v1
 */

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'PPG Signal API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// Signal endpoints
router.post('/signals', validateSignalSubmission, PPGController.submitSignal);
router.get('/signals', validateSignalQuery, PPGController.getAllSignals);
router.get('/signals/stats', PPGController.getStats);
router.get('/signals/export', validateExportFormat, PPGController.exportSignals);
router.get('/signals/:id', validateSignalId, PPGController.getSignalById);
router.delete('/signals/:id', validateSignalId, PPGController.deleteSignal);

// Analysis endpoint (analyze without saving)
router.post('/signals/analyze', validateAnalysisRequest, PPGController.analyzeSignal);

module.exports = router;
