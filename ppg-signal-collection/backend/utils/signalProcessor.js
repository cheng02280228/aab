const { SIGNAL_CONSTANTS } = require('../../shared/constants');

/**
 * Signal Processing Utilities for PPG data
 * Implements various signal processing algorithms
 */

class SignalProcessor {
  /**
   * Remove DC component (mean) from signal
   */
  static removeDC(signal) {
    const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length;
    return signal.map(val => val - mean);
  }

  /**
   * Apply moving average filter for smoothing
   */
  static movingAverage(signal, windowSize = 5) {
    const result = [];
    for (let i = 0; i < signal.length; i++) {
      const start = Math.max(0, i - Math.floor(windowSize / 2));
      const end = Math.min(signal.length, i + Math.floor(windowSize / 2) + 1);
      const window = signal.slice(start, end);
      const avg = window.reduce((sum, val) => sum + val, 0) / window.length;
      result.push(avg);
    }
    return result;
  }

  /**
   * Normalize signal to range [0, 1]
   */
  static normalize(signal) {
    const min = Math.min(...signal);
    const max = Math.max(...signal);
    const range = max - min;

    if (range === 0) return signal.map(() => 0);

    return signal.map(val => (val - min) / range);
  }

  /**
   * Calculate signal quality based on various metrics
   */
  static calculateQuality(signal) {
    if (!signal || signal.length === 0) return 0;

    // Calculate SNR-like metric
    const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length;
    const variance = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length;
    const stdDev = Math.sqrt(variance);

    // Calculate signal strength (range)
    const min = Math.min(...signal);
    const max = Math.max(...signal);
    const range = max - min;

    // Normalize range to 0-1 (assuming typical PPG range)
    const normalizedRange = Math.min(range / 100, 1);

    // Calculate coefficient of variation
    const cv = mean !== 0 ? stdDev / Math.abs(mean) : 0;

    // Quality score based on signal strength and consistency
    // Higher range is better, moderate CV is better (too low or too high is bad)
    const qualityScore = normalizedRange * (1 - Math.min(cv, 1));

    return Math.max(0, Math.min(1, qualityScore));
  }

  /**
   * Detect peaks in signal using simple threshold method
   */
  static detectPeaks(signal, threshold = 0.5) {
    const peaks = [];
    const normalized = this.normalize(signal);

    for (let i = 1; i < normalized.length - 1; i++) {
      if (normalized[i] > threshold &&
          normalized[i] > normalized[i - 1] &&
          normalized[i] > normalized[i + 1]) {
        peaks.push(i);
      }
    }

    return peaks;
  }

  /**
   * Calculate heart rate from signal
   */
  static calculateHeartRate(signal, sampleRate = SIGNAL_CONSTANTS.SAMPLE_RATE) {
    if (!signal || signal.length < SIGNAL_CONSTANTS.MIN_SAMPLES) {
      return null;
    }

    // Preprocess signal
    const dcRemoved = this.removeDC(signal);
    const smoothed = this.movingAverage(dcRemoved, 3);
    const normalized = this.normalize(smoothed);

    // Detect peaks
    const peaks = this.detectPeaks(normalized, 0.6);

    if (peaks.length < 2) {
      return null;
    }

    // Calculate average interval between peaks
    const intervals = [];
    for (let i = 1; i < peaks.length; i++) {
      intervals.push(peaks[i] - peaks[i - 1]);
    }

    if (intervals.length === 0) {
      return null;
    }

    // Average interval in samples
    const avgInterval = intervals.reduce((sum, val) => sum + val, 0) / intervals.length;

    // Convert to heart rate (BPM)
    const heartRate = (60 * sampleRate) / avgInterval;

    // Validate heart rate is within physiological range
    if (heartRate < SIGNAL_CONSTANTS.MIN_HR || heartRate > SIGNAL_CONSTANTS.MAX_HR) {
      return null;
    }

    return Math.round(heartRate);
  }

  /**
   * Perform FFT-like analysis (simplified power spectrum)
   * This is a simplified version - for production, use a proper FFT library
   */
  static analyzeFrequency(signal, sampleRate = SIGNAL_CONSTANTS.SAMPLE_RATE) {
    const N = signal.length;
    const processed = this.removeDC(signal);

    // Find dominant frequency by autocorrelation
    let maxCorr = 0;
    let bestLag = 0;

    const minLag = Math.floor(sampleRate / SIGNAL_CONSTANTS.FREQ_MAX);
    const maxLag = Math.floor(sampleRate / SIGNAL_CONSTANTS.FREQ_MIN);

    for (let lag = minLag; lag < maxLag && lag < N / 2; lag++) {
      let correlation = 0;
      for (let i = 0; i < N - lag; i++) {
        correlation += processed[i] * processed[i + lag];
      }

      if (correlation > maxCorr) {
        maxCorr = correlation;
        bestLag = lag;
      }
    }

    if (bestLag === 0) return null;

    const frequency = sampleRate / bestLag;
    const heartRate = frequency * 60;

    return {
      frequency: frequency.toFixed(2),
      heartRate: Math.round(heartRate),
      confidence: Math.min(maxCorr / (N * 100), 1),
    };
  }

  /**
   * Process raw PPG signal and extract features
   */
  static processSignal(rawSignal, sampleRate = SIGNAL_CONSTANTS.SAMPLE_RATE) {
    if (!rawSignal || rawSignal.length < SIGNAL_CONSTANTS.MIN_SAMPLES) {
      return null;
    }

    // Step 1: Preprocess signal
    const dcRemoved = this.removeDC(rawSignal);
    const smoothed = this.movingAverage(dcRemoved, 5);
    const processedSignal = this.normalize(smoothed);

    // Step 2: Calculate quality
    const quality = this.calculateQuality(rawSignal);

    // Step 3: Calculate heart rate
    const heartRate = this.calculateHeartRate(rawSignal, sampleRate);

    // Step 4: Frequency analysis
    const freqAnalysis = this.analyzeFrequency(rawSignal, sampleRate);

    // Step 5: Detect peaks
    const peaks = this.detectPeaks(processedSignal, 0.6);

    return {
      processedSignal,
      heartRate,
      quality,
      frequencyAnalysis: freqAnalysis,
      peaks,
      peakCount: peaks.length,
      duration: rawSignal.length / sampleRate,
    };
  }
}

module.exports = SignalProcessor;
