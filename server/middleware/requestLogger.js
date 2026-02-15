/**
 * Request Logging Middleware
 * Logs all HTTP requests and tracks metrics
 */

const logger = require('../services/logger');
const metricsTracker = require('../services/metricsTracker');

/**
 * Request logger middleware
 */
function requestLogger(req, res, next) {
  const startTime = Date.now();

  // Capture response finish event
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const success = res.statusCode < 400;

    // Log request
    logger.logRequest(req, duration);

    // Track metrics
    const endpoint = `${req.method} ${req.route?.path || req.path}`;
    metricsTracker.trackRequest(endpoint, duration, success);
  });

  next();
}

module.exports = requestLogger;
