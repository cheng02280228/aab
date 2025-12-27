/**
 * Main Application Logic
 * Coordinates UI, capture, and API communication
 */

class App {
  constructor() {
    this.ppgCapture = new PPGCapture();
    this.currentResult = null;

    // DOM elements
    this.elements = {
      instructionsCard: document.getElementById('instructionsCard'),
      videoCard: document.getElementById('videoCard'),
      chartCard: document.getElementById('chartCard'),
      resultsCard: document.getElementById('resultsCard'),
      startBtn: document.getElementById('startBtn'),
      stopBtn: document.getElementById('stopBtn'),
      saveBtn: document.getElementById('saveBtn'),
      newMeasurementBtn: document.getElementById('newMeasurementBtn'),
      loadHistoryBtn: document.getElementById('loadHistoryBtn'),
      videoElement: document.getElementById('videoElement'),
      canvas: document.getElementById('canvas'),
      signalChart: document.getElementById('signalChart'),
      statusText: document.getElementById('statusText'),
      qualityText: document.getElementById('qualityText'),
      progressBar: document.getElementById('progressBar'),
      progressText: document.getElementById('progressText'),
      heartRateValue: document.getElementById('heartRateValue'),
      resultQuality: document.getElementById('resultQuality'),
      resultDuration: document.getElementById('resultDuration'),
      resultSamples: document.getElementById('resultSamples'),
      resultTimestamp: document.getElementById('resultTimestamp'),
      saveStatus: document.getElementById('saveStatus'),
      historyList: document.getElementById('historyList'),
      errorModal: document.getElementById('errorModal'),
      errorMessage: document.getElementById('errorMessage'),
      closeErrorBtn: document.getElementById('closeErrorBtn'),
    };

    this.init();
  }

  /**
   * Initialize application
   */
  async init() {
    // Set up event listeners
    this.setupEventListeners();

    // Set up PPG capture callbacks
    this.setupCaptureCallbacks();

    // Check device support
    await this.checkDeviceSupport();

    console.log('PPG Signal Collection App initialized');
  }

  /**
   * Set up event listeners
   */
  setupEventListeners() {
    this.elements.startBtn.addEventListener('click', () => this.startMeasurement());
    this.elements.stopBtn.addEventListener('click', () => this.stopMeasurement());
    this.elements.saveBtn.addEventListener('click', () => this.saveResult());
    this.elements.newMeasurementBtn.addEventListener('click', () => this.newMeasurement());
    this.elements.loadHistoryBtn.addEventListener('click', () => this.loadHistory());
    this.elements.closeErrorBtn.addEventListener('click', () => this.hideError());
  }

  /**
   * Set up PPG capture callbacks
   */
  setupCaptureCallbacks() {
    this.ppgCapture.on('cameraStarted', () => {
      this.updateStatus('Camera ready - Place finger over lens');
      setTimeout(() => {
        this.ppgCapture.startCapture();
      }, 1000);
    });

    this.ppgCapture.on('captureStarted', () => {
      this.updateStatus('Capturing signal...');
      this.showCard('chartCard');
    });

    this.ppgCapture.on('frameCapture', (data) => {
      this.updateProgress(data.progress);
      this.updateQuality('Capturing...');

      // Update chart periodically
      if (data.sampleCount % 10 === 0) {
        const signalData = this.ppgCapture.getSignalData();
        SignalProcessing.drawSignal(this.elements.signalChart, signalData.rawSignal);
      }
    });

    this.ppgCapture.on('qualityUpdate', (data) => {
      this.updateQuality(data.qualityLevel);
    });

    this.ppgCapture.on('captureComplete', (data) => {
      this.handleCaptureComplete(data);
    });

    this.ppgCapture.on('error', (error) => {
      this.showError(error.message);
      this.reset();
    });
  }

  /**
   * Check device support
   */
  async checkDeviceSupport() {
    const support = await PPGCapture.checkSupport();

    if (!support.getUserMedia) {
      this.showError('Your browser does not support camera access. Please use a modern browser.');
      this.elements.startBtn.disabled = true;
      return false;
    }

    if (!support.camera) {
      this.showError('Camera access is required for PPG measurement.');
      this.elements.startBtn.disabled = true;
      return false;
    }

    if (!support.torch) {
      console.warn('Torch/flash not available - measurement quality may be lower');
    }

    return true;
  }

  /**
   * Start measurement
   */
  async startMeasurement() {
    try {
      // Hide instructions, show video
      this.hideCard('instructionsCard');
      this.showCard('videoCard');

      this.updateStatus('Requesting camera access...');

      // Initialize capture
      await this.ppgCapture.init(this.elements.videoElement, this.elements.canvas);

      // Start camera
      const success = await this.ppgCapture.startCamera();

      if (!success) {
        throw new Error('Failed to start camera');
      }
    } catch (error) {
      console.error('Start measurement error:', error);
      this.showError(error.message);
      this.reset();
    }
  }

  /**
   * Stop measurement
   */
  stopMeasurement() {
    this.ppgCapture.stopCamera();
    this.reset();
  }

  /**
   * Handle capture complete
   */
  handleCaptureComplete(data) {
    console.log('Capture complete:', data);

    this.currentResult = data;

    // Stop camera
    this.ppgCapture.stopCamera();

    // Hide video and chart cards
    this.hideCard('videoCard');
    this.hideCard('chartCard');

    // Show results
    this.displayResults(data);
  }

  /**
   * Display results
   */
  displayResults(data) {
    const { analysis, rawSignal, sampleRate } = data;

    // Update result display
    this.elements.heartRateValue.textContent = analysis.heartRate || '--';
    this.elements.resultQuality.textContent = analysis.qualityLevel;
    this.elements.resultDuration.textContent = analysis.duration + 's';
    this.elements.resultSamples.textContent = analysis.sampleCount;
    this.elements.resultTimestamp.textContent = new Date().toLocaleString();

    // Apply quality color
    const qualityClass = this.getQualityClass(parseFloat(analysis.quality));
    this.elements.resultQuality.className = 'metric-value ' + qualityClass;

    // Show results card
    this.showCard('resultsCard');

    // Clear save status
    this.elements.saveStatus.textContent = '';
    this.elements.saveStatus.className = 'save-status';
  }

  /**
   * Save result to server
   */
  async saveResult() {
    if (!this.currentResult) return;

    try {
      this.elements.saveBtn.disabled = true;
      this.elements.saveBtn.textContent = 'Saving...';

      const response = await window.API.submitSignal({
        rawSignal: this.currentResult.rawSignal,
        sampleRate: this.currentResult.sampleRate,
        metadata: {
          userAgent: navigator.userAgent,
          timestamp: new Date().toISOString(),
        },
      });

      if (response.success) {
        this.showSaveStatus('Signal saved successfully!', 'success');
        this.elements.saveBtn.textContent = '✓ Saved';
      } else {
        throw new Error(response.error || 'Failed to save signal');
      }
    } catch (error) {
      console.error('Save error:', error);
      this.showSaveStatus('Failed to save: ' + error.message, 'error');
      this.elements.saveBtn.disabled = false;
      this.elements.saveBtn.textContent = 'Save Result';
    }
  }

  /**
   * Start new measurement
   */
  newMeasurement() {
    this.reset();
    this.showCard('instructionsCard');
    this.currentResult = null;
  }

  /**
   * Load measurement history
   */
  async loadHistory() {
    try {
      this.elements.loadHistoryBtn.textContent = 'Loading...';
      this.elements.loadHistoryBtn.disabled = true;

      const response = await window.API.getSignals({ limit: 10 });

      if (response.success && response.data.length > 0) {
        this.displayHistory(response.data);
      } else {
        this.elements.historyList.innerHTML = '<p class="empty-state">No measurements found</p>';
      }
    } catch (error) {
      console.error('Load history error:', error);
      this.showError('Failed to load history: ' + error.message);
    } finally {
      this.elements.loadHistoryBtn.textContent = 'Load History';
      this.elements.loadHistoryBtn.disabled = false;
    }
  }

  /**
   * Display history
   */
  displayHistory(signals) {
    this.elements.historyList.innerHTML = '';

    signals.forEach(signal => {
      const item = document.createElement('div');
      item.className = 'history-item';

      const date = new Date(signal.timestamp);
      const timeStr = date.toLocaleString();

      item.innerHTML = `
        <div class="history-item-info">
          <div class="history-item-hr">${signal.heartRate || '--'} BPM</div>
          <div class="history-item-time">${timeStr}</div>
        </div>
      `;

      this.elements.historyList.appendChild(item);
    });
  }

  /**
   * Update status text
   */
  updateStatus(text) {
    this.elements.statusText.textContent = text;
  }

  /**
   * Update quality text
   */
  updateQuality(text) {
    this.elements.qualityText.textContent = text;
  }

  /**
   * Update progress
   */
  updateProgress(percent) {
    this.elements.progressBar.style.width = percent + '%';
    this.elements.progressText.textContent = Math.round(percent) + '%';
  }

  /**
   * Show save status
   */
  showSaveStatus(message, type) {
    this.elements.saveStatus.textContent = message;
    this.elements.saveStatus.className = 'save-status ' + type;
  }

  /**
   * Show/hide cards
   */
  showCard(cardId) {
    this.elements[cardId].style.display = 'block';
  }

  hideCard(cardId) {
    this.elements[cardId].style.display = 'none';
  }

  /**
   * Show error modal
   */
  showError(message) {
    this.elements.errorMessage.textContent = message;
    this.elements.errorModal.style.display = 'flex';
  }

  /**
   * Hide error modal
   */
  hideError() {
    this.elements.errorModal.style.display = 'none';
  }

  /**
   * Get quality CSS class
   */
  getQualityClass(quality) {
    if (quality >= 0.9) return 'text-success';
    if (quality >= 0.7) return 'text-success';
    if (quality >= 0.5) return 'text-warning';
    return 'text-danger';
  }

  /**
   * Reset application state
   */
  reset() {
    this.hideCard('videoCard');
    this.hideCard('chartCard');
    this.hideCard('resultsCard');

    this.updateProgress(0);
    this.updateStatus('');
    this.updateQuality('--');

    this.elements.saveBtn.disabled = false;
    this.elements.saveBtn.textContent = 'Save Result';
  }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.app = new App();
});
