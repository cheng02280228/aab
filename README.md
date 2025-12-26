# Finger Signal Acquisition System (TCM)

A comprehensive **Touch Contact Monitoring (TCM)** system for real-time finger signal acquisition, processing, and analysis. Designed for mobile devices with full multi-touch support.

## Features

### 🎯 Core Capabilities
- **Multi-touch Support**: Track multiple fingers simultaneously
- **Real-time Signal Processing**: Smoothing filters and noise reduction
- **Velocity & Acceleration Tracking**: Calculate movement dynamics
- **Gesture Detection**: Recognize swipes, taps, and movement patterns
- **Data Visualization**: Real-time charts for position, velocity, and acceleration

### 📊 Signal Analysis
- Position tracking (X, Y coordinates)
- Velocity calculation (magnitude and direction)
- Acceleration measurement
- Configurable smoothing filters
- Velocity threshold adjustment

### 💾 Data Export
- **CSV Export**: Structured data for analysis in Excel, Python, MATLAB
- **JSON Export**: Complete metadata and signal data
- **Report Generation**: Statistical summary and analysis

### 📱 Mobile Optimized
- Touch event handling
- Responsive design
- Multi-touch gesture support
- High-DPI display support
- Optimized for touchscreens

## Quick Start

### Desktop Testing
1. Open `finger-signal-acquisition.html` in a web browser
2. Use mouse to simulate touch events
3. Click "Start Recording" to begin data acquisition

### Mobile Usage
1. Transfer `finger-signal-acquisition.html` to your mobile device
2. Open in Safari (iOS) or Chrome (Android)
3. Use your fingers on the touch acquisition area
4. Record and analyze finger movements

## How to Use

### 1. Recording Data
1. **Start Recording**: Click the "Start Recording" button
2. **Touch the Canvas**: Use your finger(s) to interact with the acquisition area
3. **Stop Recording**: Click "Stop Recording" when finished
4. **Export Data**: Choose CSV, JSON, or generate a report

### 2. Signal Processing
- **Smoothing Factor** (0-1): Adjust noise filtering
  - Lower values = more responsive, noisier
  - Higher values = smoother, less responsive

- **Velocity Threshold**: Set minimum velocity for gesture detection
  - Helps distinguish intentional movements from jitter

### 3. Understanding the Visualizations

#### Touch Acquisition Area
- **Blue circle**: Current touch position
- **Blue line**: Trail showing movement path
- **Red arrow**: Velocity vector showing direction and speed
- **Info text**: Real-time position and velocity data

#### Real-time Charts
- **X-Position**: Horizontal movement over time
- **Y-Position**: Vertical movement over time
- **Velocity Magnitude**: Speed of movement
- **Acceleration**: Rate of velocity change

### 4. Gesture Detection
The system automatically detects:
- **Stationary**: Finger not moving (velocity < 50 px/s)
- **Swipe Right/Left**: Horizontal gestures
- **Swipe Up/Down**: Vertical gestures
- **Diagonal Swipe**: Angled movements
- **Moving**: General movement below threshold

## Data Format

### CSV Export Structure
```csv
Timestamp(ms),TouchID,X,Y,VelocityX,VelocityY,VelocityMagnitude,AccelerationX,AccelerationY,AccelerationMagnitude
0,finger1,150,200,0,0,0,0,0,0
16.7,finger1,152,198,120,-120,169.7,7200,-7200,10182.3
...
```

### JSON Export Structure
```json
{
  "metadata": {
    "exportTime": "2025-12-26T14:30:00.000Z",
    "recordingDuration": 5.2,
    "totalSamples": 312,
    "smoothingFactor": 0.3,
    "velocityThreshold": 100
  },
  "data": [
    {
      "timestamp": 0,
      "touchId": "finger1",
      "x": 150,
      "y": 200,
      "velocityX": 0,
      "velocityY": 0,
      "velocityMagnitude": 0,
      "accelerationX": 0,
      "accelerationY": 0,
      "accelerationMagnitude": 0
    }
  ]
}
```

## Technical Details

### Signal Processing Algorithms

#### Smoothing Filter
Uses exponential moving average (EMA):
```
smoothed_value = α × raw_value + (1 - α) × previous_value
```
Where α is the smoothing factor (0-1)

#### Velocity Calculation
```
velocity = (current_position - previous_position) / time_delta
```

#### Acceleration Calculation
```
acceleration = (current_velocity - previous_velocity) / time_delta
```

### Performance Metrics
- **Sample Rate**: Typically 60-120 Hz on modern devices
- **Touch Latency**: <16ms on 60Hz displays
- **Multi-touch Support**: Up to 10 simultaneous touches (device dependent)

## Use Cases

### Research Applications
- Human-computer interaction studies
- Motor skill assessment
- Gesture recognition research
- Touchscreen usability testing
- Biomechanical analysis

### Educational Applications
- Physics demonstrations (velocity, acceleration)
- Signal processing education
- Data analysis training
- Mobile app development testing

### Clinical Applications
- Fine motor skill assessment
- Tremor detection
- Coordination testing
- Rehabilitation monitoring

## Browser Compatibility

### Mobile Browsers
- ✅ Safari (iOS 12+)
- ✅ Chrome (Android 8+)
- ✅ Firefox Mobile
- ✅ Samsung Internet

### Desktop Browsers (Mouse Testing)
- ✅ Chrome 80+
- ✅ Firefox 75+
- ✅ Safari 13+
- ✅ Edge 80+

## Troubleshooting

### Touch Events Not Working
- Ensure you're using a touch-enabled device or mobile browser
- Check browser console for errors
- Try refreshing the page

### Low Sample Rate
- Close other apps to free up resources
- Check device performance mode
- Reduce smoothing factor

### Charts Not Updating
- Ensure recording is active
- Check if touch events are being detected
- Verify canvas is visible

## Project Structure

```
finger-signal-acquisition.html
├── HTML Structure
│   ├── Header with title
│   ├── Touch acquisition canvas
│   ├── Real-time visualization charts
│   └── Control panel
├── CSS Styling
│   ├── Responsive grid layout
│   ├── Mobile-optimized controls
│   └── Visual feedback elements
└── JavaScript
    ├── Touch event handling
    ├── Signal processing algorithms
    ├── Data recording and storage
    ├── Visualization engine
    └── Export functionality
```

## Advanced Configuration

### Customizing Signal Processing

Edit these parameters in the JavaScript section:

```javascript
// Maximum points to display in charts
this.maxChartPoints = 100;

// Default smoothing factor (0-1)
this.smoothingFactor = 0.3;

// Velocity threshold for gesture detection (px/s)
this.velocityThreshold = 100;
```

### Adding Custom Gestures

Add your gesture detection logic in the `detectGesture()` function:

```javascript
detectGesture(touch) {
    const velocity = Math.sqrt(touch.velocityX ** 2 + touch.velocityY ** 2);
    const angle = Math.atan2(touch.velocityY, touch.velocityX) * 180 / Math.PI;

    // Add your custom gesture logic here
    if (velocity > 500 && /* your condition */) {
        gesture = 'Your Custom Gesture';
    }

    document.getElementById('gestureDisplay').textContent = gesture;
}
```

## Data Analysis Examples

### Python Analysis
```python
import pandas as pd
import matplotlib.pyplot as plt

# Load CSV data
data = pd.read_csv('finger-signal-data.csv')

# Plot velocity over time
plt.plot(data['Timestamp(ms)'], data['VelocityMagnitude'])
plt.xlabel('Time (ms)')
plt.ylabel('Velocity (px/s)')
plt.title('Finger Velocity Profile')
plt.show()
```

### MATLAB Analysis
```matlab
% Load CSV data
data = readtable('finger-signal-data.csv');

% Calculate statistics
mean_velocity = mean(data.VelocityMagnitude);
max_velocity = max(data.VelocityMagnitude);

% Plot trajectory
figure;
plot(data.X, data.Y);
xlabel('X Position (px)');
ylabel('Y Position (px)');
title('Finger Trajectory');
axis equal;
```

## Contributing

Suggestions and improvements are welcome! Areas for enhancement:
- Additional gesture patterns
- Advanced filtering algorithms
- Machine learning integration
- Multi-session data management
- Cloud storage integration

## License

This project is open source and available for educational and research purposes.

## Credits

Developed as a comprehensive Touch Contact Monitoring (TCM) system for finger signal acquisition and analysis.

---

**Version**: 1.0
**Last Updated**: 2025-12-26
**Compatibility**: Mobile & Desktop browsers
