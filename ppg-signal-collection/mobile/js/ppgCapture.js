/**
 * PPG Capture Module
 * Handles camera access, flash control, and signal collection
 */

class PPGCapture {
  constructor() {
    this.videoElement = null;
    this.canvas = null;
    this.context = null;
    this.stream = null;
    this.track = null;
    this.isCapturing = false;
    this.captureInterval = null;
    this.signalData = [];
    this.sampleRate = window.PPG_CONSTANTS.SIGNAL_CONSTANTS.SAMPLE_RATE;
    this.targetDuration = window.PPG_CONSTANTS.SIGNAL_CONSTANTS.SIGNAL_DURATION;
    this.callbacks = {};
  }

  /**
   * Initialize capture system
   */
  async init(videoElement, canvas) {
    this.videoElement = videoElement;
    this.canvas = canvas;
    this.context = canvas.getContext('2d');

    // Set canvas size
    this.canvas.width = window.PPG_CONSTANTS.CAMERA_CONFIG.VIDEO_WIDTH;
    this.canvas.height = window.PPG_CONSTANTS.CAMERA_CONFIG.VIDEO_HEIGHT;
  }

  /**
   * Set event callbacks
   */
  on(event, callback) {
    this.callbacks[event] = callback;
  }

  /**
   * Trigger callback
   */
  trigger(event, data) {
    if (this.callbacks[event]) {
      this.callbacks[event](data);
    }
  }

  /**
   * Request camera access with torch/flash enabled
   */
  async startCamera() {
    try {
      // Request camera with specific constraints
      const constraints = {
        video: {
          facingMode: 'environment', // Back camera
          width: { ideal: window.PPG_CONSTANTS.CAMERA_CONFIG.VIDEO_WIDTH },
          height: { ideal: window.PPG_CONSTANTS.CAMERA_CONFIG.VIDEO_HEIGHT },
        },
        audio: false,
      };

      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.videoElement.srcObject = this.stream;

      // Get video track for torch control
      this.track = this.stream.getVideoTracks()[0];

      // Enable torch/flash if supported
      await this.enableTorch();

      this.trigger('cameraStarted');

      return true;
    } catch (error) {
      console.error('Camera access error:', error);
      this.trigger('error', {
        message: window.PPG_CONSTANTS.ERROR_MESSAGES.CAMERA_ERROR,
        details: error.message,
      });
      return false;
    }
  }

  /**
   * Enable camera flash/torch
   */
  async enableTorch() {
    try {
      const capabilities = this.track.getCapabilities();

      if (capabilities.torch) {
        await this.track.applyConstraints({
          advanced: [{ torch: true }],
        });
        console.log('Torch enabled');
      } else {
        console.warn('Torch not supported on this device');
        // Not a critical error, continue without torch
      }
    } catch (error) {
      console.warn('Failed to enable torch:', error);
      // Continue without torch
    }
  }

  /**
   * Start capturing PPG signal
   */
  startCapture() {
    if (this.isCapturing) return;

    this.isCapturing = true;
    this.signalData = [];

    const frameInterval = 1000 / this.sampleRate; // ms per frame

    this.captureInterval = setInterval(() => {
      this.captureFrame();
    }, frameInterval);

    this.trigger('captureStarted');
  }

  /**
   * Capture a single frame
   */
  captureFrame() {
    if (!this.isCapturing) return;

    // Extract red channel intensity
    const intensity = SignalProcessing.extractRedChannel(
      this.videoElement,
      this.canvas,
      this.context
    );

    this.signalData.push(intensity);

    // Calculate progress
    const progress = (this.signalData.length / (this.targetDuration * this.sampleRate)) * 100;

    // Check brightness for quality feedback
    const brightnessOK = SignalProcessing.checkBrightness(intensity);

    this.trigger('frameCapture', {
      intensity,
      sampleCount: this.signalData.length,
      progress: Math.min(progress, 100),
      brightnessOK,
    });

    // Calculate real-time quality (every 30 frames)
    if (this.signalData.length % 30 === 0 && this.signalData.length > 60) {
      const quality = SignalProcessing.calculateQuality(this.signalData);
      const qualityLevel = SignalProcessing.getQualityLevel(quality);

      this.trigger('qualityUpdate', {
        quality,
        qualityLevel,
      });
    }

    // Check if capture is complete
    if (this.signalData.length >= this.targetDuration * this.sampleRate) {
      this.stopCapture();
    }
  }

  /**
   * Stop capturing signal
   */
  stopCapture() {
    if (!this.isCapturing) return;

    this.isCapturing = false;

    if (this.captureInterval) {
      clearInterval(this.captureInterval);
      this.captureInterval = null;
    }

    // Analyze captured signal
    const analysis = SignalProcessing.analyzeSignal(this.signalData, this.sampleRate);

    this.trigger('captureComplete', {
      rawSignal: this.signalData,
      sampleRate: this.sampleRate,
      analysis,
    });
  }

  /**
   * Stop camera and release resources
   */
  stopCamera() {
    this.stopCapture();

    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
      this.track = null;
    }

    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }

    this.trigger('cameraStopped');
  }

  /**
   * Get current signal data
   */
  getSignalData() {
    return {
      rawSignal: this.signalData,
      sampleRate: this.sampleRate,
      duration: this.signalData.length / this.sampleRate,
    };
  }

  /**
   * Reset capture
   */
  reset() {
    this.stopCapture();
    this.signalData = [];
  }

  /**
   * Check if camera/torch is supported
   */
  static async checkSupport() {
    const support = {
      camera: false,
      torch: false,
      getUserMedia: false,
    };

    // Check getUserMedia support
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      support.getUserMedia = true;

      try {
        // Try to get camera access temporarily
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });

        support.camera = true;

        const track = stream.getVideoTracks()[0];
        const capabilities = track.getCapabilities();

        if (capabilities.torch) {
          support.torch = true;
        }

        // Stop the test stream
        stream.getTracks().forEach(track => track.stop());
      } catch (error) {
        console.error('Camera support check failed:', error);
      }
    }

    return support;
  }
}

// Make available globally
window.PPGCapture = PPGCapture;
