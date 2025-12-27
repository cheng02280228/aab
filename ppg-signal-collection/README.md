# PPG Signal Collection System

A comprehensive web-based system for collecting and analyzing Photoplethysmography (PPG) signals using smartphone cameras. This project enables non-invasive heart rate monitoring through camera-based PPG signal detection.

## Overview

This system uses a smartphone's camera and flash to detect blood volume changes in the fingertip, which creates a PPG signal that can be analyzed to calculate heart rate and other cardiovascular metrics.

### Features

- **Mobile Web Application (PWA)**: Progressive web app that works on iOS and Android
- **Camera-based PPG Capture**: Uses device camera with flash/torch for signal collection
- **Real-time Signal Processing**: Client-side signal analysis and visualization
- **REST API Backend**: Node.js/Express server for data storage and analysis
- **Signal Quality Metrics**: Real-time quality assessment of captured signals
- **Heart Rate Calculation**: Automatic heart rate detection from PPG signals
- **Data Persistence**: JSON-based storage (easily upgradeable to SQLite/MongoDB)
- **Export Capabilities**: Download data in JSON or CSV formats
- **Measurement History**: Track and review past measurements

## Technology Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Storage**: JSON file storage (configurable for database)
- **Validation**: Express-validator
- **CORS**: Enabled for mobile client access

### Frontend (Mobile)
- **Vanilla JavaScript**: No framework dependencies
- **HTML5/CSS3**: Responsive design
- **Canvas API**: For signal visualization
- **MediaDevices API**: Camera and torch control

## Project Structure

```
ppg-signal-collection/
├── backend/              # Server-side code
│   ├── server.js         # Main Express server
│   ├── config/           # Database configuration
│   ├── routes/           # API endpoints
│   ├── models/           # Data models
│   ├── controllers/      # Business logic
│   ├── middleware/       # Auth & validation
│   ├── utils/            # Signal processing
│   └── data/             # Data storage
├── mobile/               # Client-side code
│   ├── index.html        # Main application
│   ├── css/              # Stylesheets
│   ├── js/               # JavaScript modules
│   └── assets/           # Images and icons
├── shared/               # Shared constants
├── docs/                 # Documentation
└── README.md             # This file
```

## Quick Start

See [SETUP.md](docs/SETUP.md) for detailed installation instructions.

### Prerequisites

- Node.js 14+ and npm
- Modern smartphone with camera and flash
- HTTPS connection (required for camera access)

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   cd ppg-signal-collection/backend
   npm install
   ```
3. Create `.env` file from `.env.example`
4. Start the server:
   ```bash
   npm start
   ```
5. Access the app at `http://localhost:3000`

## Usage

### Taking a Measurement

1. Open the app on your smartphone
2. Click "Start Measurement"
3. Grant camera permissions
4. Place your fingertip over the back camera (covering both camera and flash)
5. Keep your finger still for ~10 seconds
6. View your heart rate and signal quality
7. Optionally save the measurement to the server

### Best Practices

- Use in a dark or dimly lit environment
- Press fingertip firmly but gently against camera
- Keep finger still during measurement
- Ensure flash/torch is enabled
- Wait for "Good" or "Excellent" quality rating before saving

## API Documentation

See [API.md](docs/API.md) for complete API reference.

### Key Endpoints

- `POST /api/v1/signals` - Submit a new PPG signal
- `GET /api/v1/signals` - Retrieve stored signals
- `GET /api/v1/signals/:id` - Get specific signal
- `POST /api/v1/signals/analyze` - Analyze without saving
- `GET /api/v1/signals/stats` - Get statistics
- `GET /api/v1/signals/export` - Export data

## Signal Processing

The system implements several signal processing techniques:

- **DC Removal**: Eliminates baseline drift
- **Moving Average Filter**: Smooths signal noise
- **Normalization**: Scales signal to standard range
- **Peak Detection**: Identifies heartbeat peaks
- **Heart Rate Calculation**: Derives BPM from peak intervals
- **Quality Assessment**: Evaluates signal reliability

See [PPG_THEORY.md](docs/PPG_THEORY.md) for detailed explanation of PPG principles and algorithms.

## Configuration

Key configuration in `backend/.env`:

```env
PORT=3000
SAMPLE_RATE=30
SIGNAL_DURATION=10
MIN_SIGNAL_QUALITY=0.7
```

See `.env.example` for all available options.

## Development

### Running in Development Mode

```bash
cd backend
npm run dev  # Uses nodemon for auto-reload
```

### Testing

The application can be tested using:
- Modern browsers (Chrome, Safari, Firefox)
- Actual smartphone devices
- Local network access via HTTPS

## Limitations

- **Not Medical Grade**: This is for research/educational purposes only
- **Camera Quality**: Results depend on device camera quality
- **Lighting Conditions**: Works best in controlled lighting
- **Movement Artifacts**: Requires steady hand
- **Browser Support**: Requires modern browser with MediaDevices API

## Security Considerations

- All data transmitted should use HTTPS in production
- Camera permissions required (user must grant access)
- Optional API key authentication supported
- Rate limiting implemented to prevent abuse
- CORS configured for specific origins

## Future Enhancements

Potential improvements:
- Advanced signal processing (FFT-based analysis)
- Heart rate variability (HRV) metrics
- SpO2 estimation (oxygen saturation)
- User authentication and profiles
- Real-time WebSocket streaming
- Machine learning for improved accuracy
- Native mobile apps (React Native/Flutter)

## Contributing

Contributions are welcome! Please ensure:
- Code follows existing style
- All features are documented
- Changes are tested on real devices

## License

MIT License - see LICENSE file for details

## Acknowledgments

- PPG signal processing algorithms based on established research
- MediaDevices API implementation following W3C standards
- Signal visualization using HTML5 Canvas

## Support

For issues, questions, or contributions:
- Open an issue on GitHub
- Refer to documentation in `/docs`
- Check PPG theory guide for signal processing questions

## Disclaimer

**This application is for educational and research purposes only. It is not intended for medical diagnosis or treatment. Always consult healthcare professionals for medical advice.**

## References

- [Photoplethysmography on Wikipedia](https://en.wikipedia.org/wiki/Photoplethysmogram)
- [MediaDevices API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices)
- Research papers on camera-based PPG (see docs/PPG_THEORY.md)
