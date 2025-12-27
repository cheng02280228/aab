# PPG Signal Theory and Methodology

Understanding the science and algorithms behind photoplethysmography (PPG) signal collection and analysis.

## Table of Contents

1. [What is PPG?](#what-is-ppg)
2. [How Camera-Based PPG Works](#how-camera-based-ppg-works)
3. [Signal Processing Pipeline](#signal-processing-pipeline)
4. [Heart Rate Calculation](#heart-rate-calculation)
5. [Quality Assessment](#quality-assessment)
6. [Limitations and Challenges](#limitations-and-challenges)
7. [References](#references)

## What is PPG?

Photoplethysmography (PPG) is an optical technique used to detect blood volume changes in the microvascular bed of tissue. It's a non-invasive method that can measure:

- **Heart rate (HR)**
- **Heart rate variability (HRV)**
- **Blood oxygen saturation (SpO2)** (with dual wavelength)
- **Blood pressure** (with calibration)

### The Principle

PPG works based on the fact that blood absorbs more light than surrounding tissue. With each heartbeat:

1. Heart pumps blood through arteries
2. Arteries expand with increased blood volume
3. More light is absorbed during systole (peak)
4. Less light is absorbed during diastole (trough)
5. These variations create a periodic signal

## How Camera-Based PPG Works

Traditional PPG uses dedicated LEDs and photodetectors. Our system uses a smartphone camera and flash instead.

### Hardware Components

1. **Light Source**: Camera flash/torch (white LED)
2. **Detector**: Camera sensor (CMOS/CCD)
3. **Medium**: Fingertip (microvascular bed)

### Signal Acquisition Process

```
Flash (Light Source)
     ↓
  Fingertip
     ↓
Blood Volume Changes (Pulsatile)
     ↓
Reflected/Transmitted Light
     ↓
Camera Sensor
     ↓
Red Channel Intensity
     ↓
PPG Signal
```

### Why Red Channel?

We extract the red channel because:
- Hemoglobin absorbs green/blue light more than red
- Red light penetrates deeper into tissue
- Red channel shows strongest pulsatile component
- Better signal-to-noise ratio for heart rate

### Measurement Setup

**Optimal Configuration:**
- Fingertip covers both camera and flash completely
- Gentle pressure (don't cut off circulation)
- Dark or dimly lit environment
- Minimal movement
- Duration: 10 seconds minimum

## Signal Processing Pipeline

Our system processes PPG signals through multiple stages:

### 1. Raw Signal Acquisition

```javascript
// Extract red channel intensity from video frames
function extractRedChannel(videoFrame) {
  // Get pixel data from center region
  // Average red channel values
  // Return mean intensity
}
```

**Sample Rate**: 30 Hz (30 frames per second)
**Duration**: 10 seconds = 300 samples

### 2. DC Component Removal

Remove the baseline (non-pulsatile) component:

```javascript
// Remove mean (DC component)
function removeDC(signal) {
  const mean = average(signal);
  return signal.map(value => value - mean);
}
```

**Why?** The DC component represents:
- Static tissue absorption
- Ambient light
- Constant blood volume

We only care about the AC component (pulsatile changes).

### 3. Filtering and Smoothing

Apply moving average filter to reduce noise:

```javascript
function movingAverage(signal, windowSize = 5) {
  // For each point, average with neighbors
  // Reduces high-frequency noise
  // Preserves heartbeat frequencies
}
```

**Window Size**: 5 samples
**Effect**: Smooths signal while preserving ~1-3 Hz frequencies (60-180 BPM)

### 4. Normalization

Scale signal to [0, 1] range:

```javascript
function normalize(signal) {
  const min = Math.min(...signal);
  const max = Math.max(...signal);
  return signal.map(value => (value - min) / (max - min));
}
```

**Purpose**:
- Standardizes amplitude
- Makes signals comparable
- Simplifies peak detection

### 5. Peak Detection

Identify heartbeat peaks:

```javascript
function detectPeaks(signal, threshold = 0.6) {
  // Find local maxima above threshold
  // Peak must be higher than neighbors
}
```

**Algorithm:**
1. For each point `i`:
   - Check if `signal[i] > threshold`
   - Check if `signal[i] > signal[i-1]`
   - Check if `signal[i] > signal[i+1]`
2. If all true, mark as peak

## Heart Rate Calculation

We use two methods for heart rate calculation:

### Method 1: Peak-to-Peak Intervals

```javascript
function calculateHRFromPeaks(peaks, sampleRate) {
  // Calculate intervals between consecutive peaks
  const intervals = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push(peaks[i] - peaks[i-1]);
  }

  // Average interval in samples
  const avgInterval = average(intervals);

  // Convert to heart rate (BPM)
  const heartRate = (60 * sampleRate) / avgInterval;

  return heartRate;
}
```

**Example:**
- Sample rate: 30 Hz
- Average peak interval: 25 samples
- Heart rate: (60 × 30) / 25 = 72 BPM

### Method 2: Autocorrelation

More robust for noisy signals:

```javascript
function calculateHRByAutocorrelation(signal, sampleRate) {
  // Find dominant periodicity using autocorrelation
  // Search lag range: 0.67-3.33 Hz (40-200 BPM)

  const minLag = sampleRate / 3.33; // 200 BPM
  const maxLag = sampleRate / 0.67; // 40 BPM

  // Find lag with maximum correlation
  const bestLag = findMaxCorrelation(signal, minLag, maxLag);

  // Convert to frequency and heart rate
  const frequency = sampleRate / bestLag;
  const heartRate = frequency * 60;

  return heartRate;
}
```

**Advantages:**
- Less sensitive to noise
- Doesn't require explicit peak detection
- Provides confidence metric

### Validation

Heart rate is validated against physiological bounds:
- **Minimum**: 40 BPM (bradycardia threshold)
- **Maximum**: 200 BPM (maximum exercise HR)

Results outside this range are rejected as invalid.

## Quality Assessment

Signal quality determines reliability of measurements.

### Quality Metrics

#### 1. Signal Strength (Range)

```javascript
function calculateRange(signal) {
  return Math.max(...signal) - Math.min(...signal);
}
```

- Higher range = stronger pulsatile signal
- Target: > 50 intensity units
- Normalized: range / 100

#### 2. Signal-to-Noise Ratio (SNR)

Approximated using coefficient of variation:

```javascript
function calculateCV(signal) {
  const mean = average(signal);
  const stdDev = standardDeviation(signal);
  return stdDev / mean;
}
```

- Lower CV = less noise relative to signal
- Optimal: 0.1 - 0.3

#### 3. Combined Quality Score

```javascript
function calculateQuality(signal) {
  const range = max(signal) - min(signal);
  const normalizedRange = min(range / 100, 1);

  const mean = average(signal);
  const stdDev = standardDeviation(signal);
  const cv = stdDev / mean;

  // Quality: range × (1 - variation)
  const quality = normalizedRange * (1 - min(cv, 1));

  return clamp(quality, 0, 1);
}
```

### Quality Levels

| Score | Level | Description | Reliability |
|-------|-------|-------------|-------------|
| 0.9-1.0 | Excellent | Very strong signal | High |
| 0.75-0.89 | Good | Clear heartbeats | Good |
| 0.6-0.74 | Fair | Detectable but noisy | Moderate |
| < 0.6 | Poor | Unreliable | Low |

**Minimum Quality**: We require ≥ 0.7 for saving measurements.

## Limitations and Challenges

### 1. Motion Artifacts

**Problem**: Movement causes large signal variations

**Solutions:**
- Instruct user to keep still
- Detect and flag motion artifacts
- Advanced: Motion compensation algorithms

### 2. Ambient Light

**Problem**: Environmental light interferes with measurement

**Solutions:**
- Use flash to overpower ambient light
- Measure in darker environments
- Advanced: Adaptive filtering

### 3. Device Variability

**Problem**: Different cameras/flashes produce different signals

**Solutions:**
- Normalize signal amplitude
- Adaptive thresholds
- Device-specific calibration

### 4. Individual Variations

**Problem**: Skin tone, finger size, blood flow vary

**Solutions:**
- Quality-based acceptance criteria
- Multiple measurement averaging
- Advanced: Machine learning calibration

### 5. Contact Quality

**Problem**: Poor camera-finger contact reduces signal

**Solutions:**
- Real-time quality feedback
- Instruction to reposition finger
- Brightness monitoring

## Advanced Topics

### Frequency Domain Analysis

Using FFT for more robust analysis:

```javascript
function analyzeFrequency(signal, sampleRate) {
  // Apply FFT to signal
  const spectrum = FFT(signal);

  // Find dominant frequency in HR range (0.67-3.33 Hz)
  const dominantFreq = findPeakFrequency(spectrum, 0.67, 3.33);

  // Convert to heart rate
  const heartRate = dominantFreq * 60;

  return heartRate;
}
```

**Advantages:**
- Very robust to noise
- Identifies multiple frequency components
- Better for irregular rhythms

### Heart Rate Variability (HRV)

Analyzing variation between heartbeats:

```javascript
function calculateHRV(peaks, sampleRate) {
  // Calculate all RR intervals
  const rrIntervals = [];
  for (let i = 1; i < peaks.length; i++) {
    const interval = (peaks[i] - peaks[i-1]) / sampleRate * 1000; // ms
    rrIntervals.push(interval);
  }

  // Calculate HRV metrics
  const sdnn = standardDeviation(rrIntervals);
  const rmssd = rootMeanSquare(diff(rrIntervals));

  return { sdnn, rmssd };
}
```

**Applications:**
- Stress assessment
- Fitness monitoring
- Health screening

### SpO2 Measurement

Requires dual wavelength (red + infrared):

```javascript
// Requires separate red and IR measurements
function calculateSpO2(redSignal, irSignal) {
  const ratioRed = AC(redSignal) / DC(redSignal);
  const ratioIR = AC(irSignal) / DC(irSignal);
  const R = ratioRed / ratioIR;

  // Empirical calibration curve
  const SpO2 = 110 - 25 * R;

  return SpO2;
}
```

**Note**: Current system doesn't support SpO2 (single camera).

## Validation and Accuracy

### Expected Accuracy

With good quality signals:
- **Heart Rate**: ± 2-3 BPM vs. medical devices
- **Detection Rate**: > 95% for quality ≥ 0.7

### Factors Affecting Accuracy

1. **Signal Quality**: Most important factor
2. **Measurement Duration**: Longer = more accurate
3. **User Compliance**: Proper technique
4. **Device Quality**: Camera/flash specifications
5. **Processing Algorithm**: Peak detection accuracy

### Comparison Methods

To validate our system:
1. Compare with pulse oximeter
2. Compare with ECG
3. Use manual pulse palpation
4. Test with synthetic signals

## Best Practices for Developers

### Signal Processing

1. **Always remove DC component** before analysis
2. **Validate input data** (length, range, type)
3. **Use multiple methods** for robust results
4. **Implement quality checks** at each stage
5. **Handle edge cases** (flat signals, spikes)

### Performance Optimization

1. **Efficient algorithms**: O(n) for real-time processing
2. **Avoid unnecessary copies**: Process in-place when possible
3. **Batch operations**: Process frames in groups
4. **Web Workers**: Offload heavy computation

### User Experience

1. **Real-time feedback**: Show signal quality during capture
2. **Clear instructions**: Guide proper finger placement
3. **Visual indicators**: Display signal waveform
4. **Error handling**: Graceful degradation

## Future Enhancements

Potential improvements to the system:

1. **Machine Learning**:
   - Train models on large datasets
   - Automatic artifact detection
   - Personalized calibration

2. **Advanced Algorithms**:
   - Adaptive filtering
   - Wavelet transforms
   - Kalman filtering

3. **Multi-modal Sensing**:
   - Gyroscope for motion detection
   - Accelerometer for activity
   - Multiple wavelengths for SpO2

4. **Clinical Validation**:
   - Large-scale studies
   - Comparison with gold standards
   - Medical device certification

## References

### Scientific Papers

1. Allen, J. (2007). "Photoplethysmography and its application in clinical physiological measurement"
2. Kamshilin, A.A. et al. (2011). "A new look at the essence of the imaging photoplethysmography"
3. Poh, M.Z. et al. (2010). "Non-contact, automated cardiac pulse measurements using video imaging and blind source separation"

### Technical Resources

1. W3C MediaDevices API Specification
2. Digital Signal Processing Fundamentals
3. Biomedical Signal Processing Textbooks

### Online Resources

1. [PPG on Wikipedia](https://en.wikipedia.org/wiki/Photoplethysmogram)
2. [Heart Rate Variability Standards](https://www.ahajournals.org/)
3. [Camera API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices)

## Disclaimer

This document is for educational purposes. The PPG system described is **not a medical device** and should not be used for medical diagnosis or treatment. Always consult healthcare professionals for medical advice.

## Contributing

To improve the signal processing algorithms:

1. Test with diverse populations
2. Validate against clinical devices
3. Document improvements with data
4. Share findings with community
