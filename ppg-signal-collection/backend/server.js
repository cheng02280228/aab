require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const apiRoutes = require('./routes/api');
const { corsOptions, rateLimiter } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

/**
 * Middleware Configuration
 */

// CORS - Allow cross-origin requests from mobile client
app.use(cors(corsOptions));

// Body parser - Parse JSON request bodies
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
app.use(rateLimiter);

// Request logging
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Serve static files from mobile directory
app.use(express.static(path.join(__dirname, '../mobile')));
app.use('/shared', express.static(path.join(__dirname, '../shared')));

/**
 * API Routes
 */
app.use('/api/v1', apiRoutes);

/**
 * Root endpoint
 */
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../mobile/index.html'));
});

/**
 * 404 Handler
 */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.path,
  });
});

/**
 * Global Error Handler
 */
app.use((err, req, res, next) => {
  console.error('Error:', err);

  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

/**
 * Start Server
 */
app.listen(PORT, () => {
  console.log('='.repeat(50));
  console.log('PPG Signal Collection Server');
  console.log('='.repeat(50));
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Server running on: http://localhost:${PORT}`);
  console.log(`API endpoint: http://localhost:${PORT}/api/v1`);
  console.log(`Mobile app: http://localhost:${PORT}`);
  console.log('='.repeat(50));
});

/**
 * Graceful Shutdown
 */
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\nSIGINT received. Shutting down gracefully...');
  process.exit(0);
});

module.exports = app;
