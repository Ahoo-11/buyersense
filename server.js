const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const { setupSecurity, authLimiter, scrapingLimiter } = require('./server/middleware/security');
const { errorHandler, notFound } = require('./server/middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware (helmet, rate limiting, sanitization)
setupSecurity(app);

// CORS configuration
const corsOptions = {
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Database connection with error handling
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/buyersense')
  .then(() => {
    console.log('✅ MongoDB connected successfully');
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    // Don't exit in development, allow graceful degradation
    if (process.env.NODE_ENV === 'production') {
      process.exit(1);
    }
  });

// MongoDB connection event handlers
mongoose.connection.on('error', (err) => {
  console.error('MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected');
});

// Routes
const authRoutes = require('./server/routes/auth');
const leadRoutes = require('./server/routes/leads');
const scrapingRoutes = require('./server/routes/scraping');
const paymentRoutes = require('./server/routes/payments');

// Apply rate limiters to specific routes
app.use('/api/health', require('./server/routes/health'));
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/scraping', scrapingLimiter, scrapingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/export', require('./server/routes/export'));
app.use('/api/import', require('./server/routes/import'));
app.use('/api/social', require('./server/routes/socialListening'));
app.use('/api/scoring', require('./server/routes/advancedScoring'));
app.use('/api/enrichment', require('./server/routes/enrichment'));
app.use('/api/analytics', require('./server/routes/analytics'));
app.use('/api/webhooks', require('./server/routes/webhooks'));

// Serve static landing page
app.use(express.static('public'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  const healthcheck = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  };
  res.json(healthcheck);
});

// API documentation endpoint (basic info)
app.get('/api', (req, res) => {
  res.json({
    name: 'BuyerSense API',
    version: '1.0.0',
    description: 'AI-powered lead generation and buyer intent detection platform',
    endpoints: {
      auth: '/api/auth',
      leads: '/api/leads',
      scraping: '/api/scraping',
      payments: '/api/payments',
      social: '/api/social',
      enrichment: '/api/enrichment',
      analytics: '/api/analytics',
      webhooks: '/api/webhooks',
      health: '/api/health'
    },
    documentation: 'https://github.com/yourusername/buyersense#api-documentation'
  });
});

// 404 handler for undefined routes
app.use(notFound);

// Global error handler (must be last)
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('👋 SIGTERM signal received: closing HTTP server');
  mongoose.connection.close(() => {
    console.log('MongoDB connection closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('👋 SIGINT signal received: closing HTTP server');
  mongoose.connection.close(() => {
    console.log('MongoDB connection closed');
    process.exit(0);
  });
});

// Initialize WebSocket service
const websocketService = require('./server/services/websocket');

// Start server with WebSocket support
const http = require('http');
const server = http.createServer(app);
websocketService.initialize(server);

server.listen(PORT, () => {
  console.log(`🚀 BuyerSense server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`); 
  console.log(`🔒 Security: Rate limiting & sanitization enabled`);
  console.log(`🔌 WebSocket: Real-time updates enabled`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error('UNHANDLED REJECTION! 💥 Shutting down...');
  console.error(err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});

module.exports = app; // Export for testing
