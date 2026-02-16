/**
 * Health Check Routes
 * Provides system health, readiness, and status information
 */

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const os = require('os');

/**
 * GET /api/health
 * Basic health check - returns 200 if server is running
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

/**
 * GET /api/health/detailed
 * Detailed health check with system metrics
 */
router.get('/detailed', async (req, res) => {
  try {
    // Check MongoDB connection
    const dbStatus = mongoose.connection.readyState;
    const dbStatusMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };

    // Calculate memory usage
    const memUsage = process.memoryUsage();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();

    // System info
    const systemInfo = {
      platform: os.platform(),
      arch: os.arch(),
      nodeVersion: process.version,
      cpus: os.cpus().length,
      loadAverage: os.loadavg()
    };

    // Check external service readiness (non-blocking)
    const services = {
      database: {
        status: dbStatusMap[dbStatus] || 'unknown',
        ready: dbStatus === 1
      },
      dodoPayments: {
        configured: !!(process.env.DODO_PAYMENTS_API_KEY),
        ready: !!(process.env.DODO_PAYMENTS_API_KEY && process.env.DODO_PAYMENTS_WEBHOOK_SECRET)
      },
      email: {
        configured: !!(process.env.EMAIL_USER || process.env.SMTP_HOST),
        ready: !!(process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) || 
               !!(process.env.SMTP_HOST && process.env.SMTP_PORT)
      },
      socialListening: {
        reddit: !!process.env.REDDIT_CLIENT_ID,
        twitter: !!process.env.TWITTER_BEARER_TOKEN,
        discord: !!process.env.DISCORD_BOT_TOKEN
      }
    };

    // Overall readiness
    const isReady = services.database.ready;
    const isHealthy = isReady && memUsage.heapUsed < (memUsage.heapTotal * 0.9);

    const healthData = {
      status: isHealthy ? 'healthy' : 'degraded',
      ready: isReady,
      timestamp: new Date().toISOString(),
      uptime: {
        seconds: Math.floor(process.uptime()),
        formatted: formatUptime(process.uptime())
      },
      memory: {
        heap: {
          used: formatBytes(memUsage.heapUsed),
          total: formatBytes(memUsage.heapTotal),
          percentage: ((memUsage.heapUsed / memUsage.heapTotal) * 100).toFixed(2) + '%'
        },
        system: {
          total: formatBytes(totalMem),
          free: formatBytes(freeMem),
          used: formatBytes(totalMem - freeMem),
          percentage: (((totalMem - freeMem) / totalMem) * 100).toFixed(2) + '%'
        }
      },
      services,
      system: systemInfo,
      environment: process.env.NODE_ENV || 'development'
    };

    res.status(isReady ? 200 : 503).json(healthData);
  } catch (error) {
    console.error('Health check error:', error);
    res.status(503).json({
      status: 'error',
      ready: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/health/ready
 * Kubernetes-style readiness probe
 */
router.get('/ready', async (req, res) => {
  try {
    const dbReady = mongoose.connection.readyState === 1;
    
    if (dbReady) {
      res.status(200).json({
        ready: true,
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(503).json({
        ready: false,
        reason: 'Database not connected',
        timestamp: new Date().toISOString()
      });
    }
  } catch (error) {
    res.status(503).json({
      ready: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/health/live
 * Kubernetes-style liveness probe
 */
router.get('/live', (req, res) => {
  res.status(200).json({
    alive: true,
    timestamp: new Date().toISOString()
  });
});

/**
 * Helper: Format uptime in human-readable format
 */
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);

  return parts.join(' ');
}

/**
 * Helper: Format bytes in human-readable format
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

module.exports = router;

/**
 * GET /api/health/metrics
 * Application metrics and performance data
 */
const metricsTracker = require('../services/metricsTracker');

router.get('/metrics', (req, res) => {
  try {
    const detailed = req.query.detailed === 'true';
    
    if (detailed) {
      res.json(metricsTracker.getMetrics());
    } else {
      res.json(metricsTracker.getSummary());
    }
  } catch (error) {
    console.error('Metrics error:', error);
    res.status(500).json({
      error: 'Failed to retrieve metrics',
      message: error.message
    });
  }
});
