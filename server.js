const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const http = require('http');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// Initialize WebSocket service
const wsService = require('./server/services/websocket');
wsService.initialize(server);

// Security middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many authentication attempts, please try again later'
});

const scrapingLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50,
  message: 'Scraping rate limit exceeded'
});

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/buyersense';

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB connected'))
.catch(err => console.error('❌ MongoDB connection error:', err));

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

// WebSocket stats endpoint
app.get('/api/ws/stats', (req, res) => {
  res.json(wsService.getStats());
});

// Serve static landing page
app.use(express.static('public'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  const healthcheck = {
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    websocket: {
      active: wsService.clients.size,
      enabled: true
    }
  };
  
  res.json(healthcheck);
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 BuyerSense API running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔌 WebSocket enabled on ws://localhost:${PORT}/ws`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    mongoose.connection.close(false, () => {
      console.log('MongoDB connection closed');
      process.exit(0);
    });
  });
});

module.exports = { app, server, wsService };
