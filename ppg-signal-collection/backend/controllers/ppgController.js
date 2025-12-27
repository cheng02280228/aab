const database = require('../config/database');
const PPGSignal = require('../models/ppgSignal');
const SignalProcessor = require('../utils/signalProcessor');
const { HTTP_STATUS, ERROR_MESSAGES } = require('../../shared/constants');

/**
 * Controller for PPG signal operations
 */

class PPGController {
  /**
   * Submit a new PPG signal
   * POST /api/v1/signals
   */
  static async submitSignal(req, res) {
    try {
      const { rawSignal, sampleRate, metadata } = req.body;

      // Process the signal
      const processed = SignalProcessor.processSignal(rawSignal, sampleRate);

      if (!processed) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          error: ERROR_MESSAGES.ANALYSIS_FAILED,
        });
      }

      // Create signal object
      const signalData = {
        rawSignal,
        processedSignal: processed.processedSignal,
        heartRate: processed.heartRate,
        quality: processed.quality,
        duration: processed.duration,
        sampleRate: sampleRate || 30,
        metadata: metadata || {},
      };

      const signal = new PPGSignal(signalData);

      // Validate signal
      const validation = signal.validate();
      if (!validation.isValid) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          errors: validation.errors,
        });
      }

      // Save to database
      const saved = database.addSignal(signal.toJSON());

      if (!saved) {
        return res.status(HTTP_STATUS.INTERNAL_ERROR).json({
          success: false,
          error: ERROR_MESSAGES.SERVER_ERROR,
        });
      }

      res.status(HTTP_STATUS.CREATED).json({
        success: true,
        data: {
          id: signal.id,
          heartRate: signal.heartRate,
          quality: signal.quality,
          duration: signal.duration,
          timestamp: signal.timestamp,
          analysis: {
            frequencyAnalysis: processed.frequencyAnalysis,
            peakCount: processed.peakCount,
            statistics: signal.getStatistics(),
          },
        },
      });
    } catch (error) {
      console.error('Error submitting signal:', error);
      res.status(HTTP_STATUS.INTERNAL_ERROR).json({
        success: false,
        error: ERROR_MESSAGES.SERVER_ERROR,
        details: error.message,
      });
    }
  }

  /**
   * Get all signals with optional filtering
   * GET /api/v1/signals
   */
  static async getAllSignals(req, res) {
    try {
      const { startDate, endDate, minQuality, limit } = req.query;

      const filter = {
        startDate,
        endDate,
        minQuality: minQuality ? parseFloat(minQuality) : undefined,
        limit: limit ? parseInt(limit) : undefined,
      };

      const signals = database.getSignalsWithFilter(filter);

      // Return summaries (without raw data) for list view
      const summaries = signals.map(s => {
        const signal = PPGSignal.fromJSON(s);
        return signal.getSummary();
      });

      res.json({
        success: true,
        count: summaries.length,
        data: summaries,
      });
    } catch (error) {
      console.error('Error fetching signals:', error);
      res.status(HTTP_STATUS.INTERNAL_ERROR).json({
        success: false,
        error: ERROR_MESSAGES.SERVER_ERROR,
        details: error.message,
      });
    }
  }

  /**
   * Get a specific signal by ID
   * GET /api/v1/signals/:id
   */
  static async getSignalById(req, res) {
    try {
      const { id } = req.params;
      const signalData = database.getSignalById(id);

      if (!signalData) {
        return res.status(HTTP_STATUS.NOT_FOUND).json({
          success: false,
          error: 'Signal not found',
        });
      }

      const signal = PPGSignal.fromJSON(signalData);

      res.json({
        success: true,
        data: signal.toJSON(),
      });
    } catch (error) {
      console.error('Error fetching signal:', error);
      res.status(HTTP_STATUS.INTERNAL_ERROR).json({
        success: false,
        error: ERROR_MESSAGES.SERVER_ERROR,
        details: error.message,
      });
    }
  }

  /**
   * Delete a signal by ID
   * DELETE /api/v1/signals/:id
   */
  static async deleteSignal(req, res) {
    try {
      const { id } = req.params;
      const deleted = database.deleteSignal(id);

      if (!deleted) {
        return res.status(HTTP_STATUS.NOT_FOUND).json({
          success: false,
          error: 'Signal not found',
        });
      }

      res.json({
        success: true,
        message: 'Signal deleted successfully',
      });
    } catch (error) {
      console.error('Error deleting signal:', error);
      res.status(HTTP_STATUS.INTERNAL_ERROR).json({
        success: false,
        error: ERROR_MESSAGES.SERVER_ERROR,
        details: error.message,
      });
    }
  }

  /**
   * Analyze a signal without saving
   * POST /api/v1/signals/analyze
   */
  static async analyzeSignal(req, res) {
    try {
      const { signal, sampleRate } = req.body;

      const processed = SignalProcessor.processSignal(signal, sampleRate);

      if (!processed) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          error: ERROR_MESSAGES.ANALYSIS_FAILED,
        });
      }

      res.json({
        success: true,
        data: {
          heartRate: processed.heartRate,
          quality: processed.quality,
          duration: processed.duration,
          frequencyAnalysis: processed.frequencyAnalysis,
          peakCount: processed.peakCount,
        },
      });
    } catch (error) {
      console.error('Error analyzing signal:', error);
      res.status(HTTP_STATUS.INTERNAL_ERROR).json({
        success: false,
        error: ERROR_MESSAGES.SERVER_ERROR,
        details: error.message,
      });
    }
  }

  /**
   * Get statistics about stored signals
   * GET /api/v1/signals/stats
   */
  static async getStats(req, res) {
    try {
      const stats = database.getStats();

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
      res.status(HTTP_STATUS.INTERNAL_ERROR).json({
        success: false,
        error: ERROR_MESSAGES.SERVER_ERROR,
        details: error.message,
      });
    }
  }

  /**
   * Export signals in various formats
   * GET /api/v1/signals/export
   */
  static async exportSignals(req, res) {
    try {
      const { format = 'json' } = req.query;
      const signals = database.getAllSignals();

      if (format === 'csv') {
        // Generate CSV
        const csv = this.convertToCSV(signals);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=ppg_signals.csv');
        res.send(csv);
      } else {
        // JSON format
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename=ppg_signals.json');
        res.json({
          exportDate: new Date().toISOString(),
          count: signals.length,
          signals,
        });
      }
    } catch (error) {
      console.error('Error exporting signals:', error);
      res.status(HTTP_STATUS.INTERNAL_ERROR).json({
        success: false,
        error: ERROR_MESSAGES.SERVER_ERROR,
        details: error.message,
      });
    }
  }

  /**
   * Convert signals to CSV format
   */
  static convertToCSV(signals) {
    if (signals.length === 0) return '';

    const headers = ['ID', 'Timestamp', 'Heart Rate', 'Quality', 'Duration', 'Sample Rate', 'Sample Count'];
    const rows = signals.map(s => [
      s.id,
      s.timestamp,
      s.heartRate || 'N/A',
      s.quality.toFixed(3),
      s.duration.toFixed(2),
      s.sampleRate,
      s.rawSignal.length,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(',')),
    ].join('\n');

    return csvContent;
  }
}

module.exports = PPGController;
