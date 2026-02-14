const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/buyersense', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Routes
const authRoutes = require('./server/routes/auth');
const leadRoutes = require('./server/routes/leads');
const scrapingRoutes = require('./server/routes/scraping');
const paymentRoutes = require('./server/routes/payments');

app.use('/api/auth', authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/scraping', scrapingRoutes);
app.use('/api/payments', paymentRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`BuyerSense server running on port ${PORT}`);
});