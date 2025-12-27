/**
 * Client-side Signal Processing for PPG
 */

class SignalProcessing {
  /**
   * Extract red channel intensity from video frame
   */
  static extractRedChannel(videoElement, canvas, context) {
    const width = canvas.width;
    const height = canvas.height;

    // Draw current video frame to canvas
    context.drawImage(videoElement, 0, 0, width, height);

    // Get pixel data
    const imageData = context.getImageData(0, 0, width, height);
    const data = imageData.data;

    // Calculate average red channel intensity
    let redSum = 0;
    let pixelCount = 0;

    // Sample center region only (more stable signal)
    const centerX = width / 2;
    const centerY = height / 2;
    const sampleRadius = Math.min(width, height) / 4;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dx = x - centerX;
        const dy = y - centerY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance <= sampleRadius) {
          const index = (y * width + x) * 4;
          const red = data[index];
          redSum += red;
          pixelCount++;
        }
      }
    }

    return pixelCount > 0 ? redSum / pixelCount : 0;
  }

  /**
   * Check if lighting conditions are adequate
   */
  static checkBrightness(value) {
    const { MIN_BRIGHTNESS, MAX_BRIGHTNESS } = window.PPG_CONSTANTS.SIGNAL_CONSTANTS;
    return value >= MIN_BRIGHTNESS && value <= MAX_BRIGHTNESS;
  }

  /**
   * Remove DC component (mean) from signal
   */
  static removeDC(signal) {
    const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length;
    return signal.map(val => val - mean);
  }

  /**
   * Apply simple moving average filter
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
   * Calculate signal quality metric
   */
  static calculateQuality(signal) {
    if (!signal || signal.length === 0) return 0;

    const mean = signal.reduce((sum, val) => sum + val, 0) / signal.length;
    const variance = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length;
    const stdDev = Math.sqrt(variance);

    const min = Math.min(...signal);
    const max = Math.max(...signal);
    const range = max - min;

    // Normalize range (typical PPG range is ~50-100 intensity units)
    const normalizedRange = Math.min(range / 100, 1);

    // Coefficient of variation
    const cv = mean !== 0 ? stdDev / Math.abs(mean) : 0;

    // Quality score (0-1)
    const quality = normalizedRange * (1 - Math.min(cv, 1));

    return Math.max(0, Math.min(1, quality));
  }

  /**
   * Get quality level description
   */
  static getQualityLevel(quality) {
    const { EXCELLENT, GOOD, FAIR, POOR } = window.PPG_CONSTANTS.SIGNAL_QUALITY;

    if (quality >= EXCELLENT) return 'Excellent';
    if (quality >= GOOD) return 'Good';
    if (quality >= FAIR) return 'Fair';
    if (quality >= POOR) return 'Poor';
    return 'Very Poor';
  }

  /**
   * Detect peaks in normalized signal
   */
  static detectPeaks(signal, threshold = 0.6) {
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
  static calculateHeartRate(signal, sampleRate) {
    const { MIN_HR, MAX_HR, MIN_SAMPLES } = window.PPG_CONSTANTS.SIGNAL_CONSTANTS;

    if (!signal || signal.length < MIN_SAMPLES) {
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

    const avgInterval = intervals.reduce((sum, val) => sum + val, 0) / intervals.length;
    const heartRate = (60 * sampleRate) / avgInterval;

    // Validate heart rate
    if (heartRate < MIN_HR || heartRate > MAX_HR) {
      return null;
    }

    return Math.round(heartRate);
  }

  /**
   * Draw signal on canvas
   */
  static drawSignal(canvas, signal, color = '#3498db') {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.fillStyle = '#ecf0f1';
    ctx.fillRect(0, 0, width, height);

    if (!signal || signal.length === 0) return;

    // Normalize signal
    const normalized = this.normalize(signal);

    // Draw grid
    ctx.strokeStyle = '#bdc3c7';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);

    for (let i = 0; i <= 4; i++) {
      const y = (height / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    ctx.setLineDash([]);

    // Draw signal
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();

    const xStep = width / (signal.length - 1);

    for (let i = 0; i < normalized.length; i++) {
      const x = i * xStep;
      const y = height - (normalized[i] * height * 0.8) - (height * 0.1);

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.stroke();
  }

  /**
   * Process signal and return analysis
   */
  static analyzeSignal(signal, sampleRate) {
    const heartRate = this.calculateHeartRate(signal, sampleRate);
    const quality = this.calculateQuality(signal);
    const qualityLevel = this.getQualityLevel(quality);
    const duration = signal.length / sampleRate;

    return {
      heartRate,
      quality: quality.toFixed(3),
      qualityLevel,
      duration: duration.toFixed(1),
      sampleCount: signal.length,
      isValid: heartRate !== null && quality >= window.PPG_CONSTANTS.SIGNAL_CONSTANTS.MIN_SIGNAL_QUALITY,
    };
  }
}

// Make available globally
window.SignalProcessing = SignalProcessing;
