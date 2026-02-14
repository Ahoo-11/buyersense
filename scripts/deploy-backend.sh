#!/bin/bash

# BuyerSense Backend Deployment Script
set -e

echo "🚀 BuyerSense Backend Deployment"
echo "================================"

# Check if environment variables are set
if [ -z "$MONGODB_URI" ]; then
  echo "❌ Error: MONGODB_URI not set"
  exit 1
fi

if [ -z "$JWT_SECRET" ]; then
  echo "❌ Error: JWT_SECRET not set"
  exit 1
fi

echo "✅ Environment variables validated"

# Install dependencies
echo "📦 Installing dependencies..."
npm ci --production

# Run tests (optional, skip in production)
if [ "$RUN_TESTS" = "true" ]; then
  echo "🧪 Running tests..."
  npm test
fi

# Database migration (if needed)
echo "🗄️  Checking database connection..."
node -e "
  const mongoose = require('mongoose');
  mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
      console.log('✅ Database connected');
      process.exit(0);
    })
    .catch(err => {
      console.error('❌ Database connection failed:', err.message);
      process.exit(1);
    });
"

# Start server
echo "🎬 Starting server..."
exec node server.js
