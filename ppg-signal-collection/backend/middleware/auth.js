/**
 * Authentication middleware (optional)
 * Can be extended with JWT or other authentication methods
 */

/**
 * Simple API key authentication (optional)
 * Enable by setting API_KEY in .env file
 */
const authenticateAPIKey = (req, res, next) => {
  const apiKey = process.env.API_KEY;

  // If no API key is configured, skip authentication
  if (!apiKey) {
    return next();
  }

  const requestKey = req.headers['x-api-key'] || req.query.apiKey;

  if (!requestKey) {
    return res.status(401).json({
      success: false,
      error: 'API key required',
    });
  }

  if (requestKey !== apiKey) {
    return res.status(401).json({
      success: false,
      error: 'Invalid API key',
    });
  }

  next();
};

/**
 * Rate limiting middleware (simple implementation)
 * Limits requests per IP address
 */
const rateLimiter = (() => {
  const requests = new Map();
  const windowMs = 60000; // 1 minute
  const maxRequests = 100; // 100 requests per minute

  return (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();

    if (!requests.has(ip)) {
      requests.set(ip, []);
    }

    const userRequests = requests.get(ip);

    // Remove old requests outside the time window
    const recentRequests = userRequests.filter(time => now - time < windowMs);

    if (recentRequests.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        error: 'Too many requests. Please try again later.',
      });
    }

    recentRequests.push(now);
    requests.set(ip, recentRequests);

    next();
  };
})();

/**
 * CORS configuration
 */
const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(',')
      : ['http://localhost:8080', 'http://localhost:3000'];

    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
};

module.exports = {
  authenticateAPIKey,
  rateLimiter,
  corsOptions,
};
