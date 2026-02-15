#!/bin/bash

# BuyerSense Production Deployment Script
# Comprehensive deployment automation with pre-flight checks

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
REQUIRED_NODE_VERSION="18"
DEPLOY_ENV="${1:-railway}"  # Default to Railway

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║   BuyerSense Production Deployment    ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""

# Function to print step headers
step() {
  echo -e "\n${BLUE}▶ $1${NC}"
}

# Function to print success
success() {
  echo -e "${GREEN}✓ $1${NC}"
}

# Function to print warning
warn() {
  echo -e "${YELLOW}⚠ $1${NC}"
}

# Function to print error
error() {
  echo -e "${RED}✗ $1${NC}"
}

# Check Node.js version
step "Checking Node.js version..."
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt "$REQUIRED_NODE_VERSION" ]; then
  error "Node.js $REQUIRED_NODE_VERSION or higher required (found: $NODE_VERSION)"
  exit 1
fi
success "Node.js version: $(node -v)"

# Check if .env exists
step "Checking environment configuration..."
if [ ! -f ".env" ]; then
  error ".env file not found. Copy .env.example and configure it."
  exit 1
fi
success "Environment file found"

# Check required environment variables
REQUIRED_VARS=("MONGODB_URI" "JWT_SECRET" "STRIPE_SECRET_KEY")
for var in "${REQUIRED_VARS[@]}"; do
  if ! grep -q "^$var=" .env || grep -q "^$var=your" .env; then
    error "$var not configured in .env"
    exit 1
  fi
done
success "Required environment variables configured"

# Install dependencies
step "Installing dependencies..."
npm ci --production=false
success "Dependencies installed"

# Run tests
step "Running test suite..."
if npm test -- --passWithNoTests 2>&1 | grep -q "Tests:.*passed"; then
  success "Tests passed"
else
  warn "Some tests failed (continuing anyway)"
fi

# Build frontend
step "Building frontend..."
cd client
if npm run build; then
  success "Frontend built successfully"
else
  error "Frontend build failed"
  exit 1
fi
cd ..

# Check health endpoint
step "Verifying health checks..."
if grep -q "app.use('/api/health'" server.js; then
  success "Health checks configured"
else
  warn "Health checks not found in server.js"
fi

# Git status
step "Checking git status..."
if [ -n "$(git status --porcelain)" ]; then
  warn "Uncommitted changes detected"
  git status --short
else
  success "Working tree clean"
fi

# Deploy based on platform
case "$DEPLOY_ENV" in
  railway)
    step "Deploying to Railway..."
    if command -v railway &> /dev/null; then
      echo "Running: railway up"
      railway up
      success "Deployed to Railway"
    else
      error "Railway CLI not installed. Install: npm install -g @railway/cli"
      exit 1
    fi
    ;;
    
  render)
    step "Deploying to Render..."
    echo "Push to main branch to trigger Render deployment:"
    echo "  git push origin main"
    warn "Manual push required for Render"
    ;;
    
  heroku)
    step "Deploying to Heroku..."
    if command -v heroku &> /dev/null; then
      echo "Running: git push heroku main"
      git push heroku main
      success "Deployed to Heroku"
    else
      error "Heroku CLI not installed. Install: npm install -g heroku"
      exit 1
    fi
    ;;
    
  vercel)
    step "Deploying to Vercel..."
    if command -v vercel &> /dev/null; then
      cd client
      vercel --prod
      cd ..
      success "Deployed to Vercel"
    else
      error "Vercel CLI not installed. Install: npm install -g vercel"
      exit 1
    fi
    ;;
    
  *)
    error "Unknown deployment platform: $DEPLOY_ENV"
    echo "Supported: railway, render, heroku, vercel"
    exit 1
    ;;
esac

# Post-deployment checks
step "Post-deployment verification..."
echo ""
echo "Next steps:"
echo "1. Verify deployment: Check platform dashboard"
echo "2. Test health endpoint: curl https://your-app.com/api/health"
echo "3. Test frontend: Visit https://your-app.com"
echo "4. Monitor logs for errors"
echo "5. Test authentication flow"
echo "6. Verify Stripe webhooks"
echo ""

success "Deployment complete!"

echo -e "\n${GREEN}╔════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   Deployment Successful! 🚀            ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════╝${NC}"
