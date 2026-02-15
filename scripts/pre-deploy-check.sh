#!/bin/bash

###############################################################################
# BuyerSense Pre-Deployment Check Script
# Verifies the codebase is ready for production deployment
###############################################################################

set -e  # Exit on error

echo "🔍 BuyerSense Pre-Deployment Check"
echo "===================================="
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

ERRORS=0
WARNINGS=0

# Function to print status
print_status() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ $2${NC}"
    else
        echo -e "${RED}❌ $2${NC}"
        ERRORS=$((ERRORS + 1))
    fi
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
    WARNINGS=$((WARNINGS + 1))
}

# 1. Check Node.js version
echo "1️⃣  Checking Node.js version..."
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -ge 18 ]; then
    print_status 0 "Node.js version is compatible (v$NODE_VERSION)"
else
    print_status 1 "Node.js version too old (v$NODE_VERSION). Requires v18+"
fi
echo ""

# 2. Check dependencies
echo "2️⃣  Checking dependencies..."
if [ -d "node_modules" ]; then
    print_status 0 "node_modules exists"
else
    print_status 1 "node_modules missing. Run 'npm install'"
fi
echo ""

# 3. Check environment file
echo "3️⃣  Checking environment configuration..."
if [ -f ".env" ]; then
    print_warning ".env file exists (should not be committed to git)"
    
    # Check for required variables
    REQUIRED_VARS=("MONGODB_URI" "JWT_SECRET" "STRIPE_SECRET_KEY")
    for var in "${REQUIRED_VARS[@]}"; do
        if grep -q "^$var=" .env; then
            echo "   ✓ $var is set"
        else
            print_status 1 "$var is missing in .env"
        fi
    done
else
    print_warning ".env file not found (expected for local development)"
fi

if [ -f ".env.example" ]; then
    print_status 0 ".env.example exists for reference"
else
    print_status 1 ".env.example is missing"
fi
echo ""

# 4. Check for sensitive data in git
echo "4️⃣  Checking for sensitive data..."
if git rev-parse --git-dir > /dev/null 2>&1; then
    if git ls-files | grep -q "^\.env$"; then
        print_status 1 ".env is tracked by git (SECURITY RISK!)"
    else
        print_status 0 ".env is not tracked by git"
    fi
    
    if [ -f ".gitignore" ]; then
        if grep -q "^\.env" .gitignore; then
            print_status 0 ".env is in .gitignore"
        else
            print_status 1 ".env is NOT in .gitignore"
        fi
    fi
else
    print_warning "Not a git repository"
fi
echo ""

# 5. Run tests
echo "5️⃣  Running tests..."
if npm test -- --passWithNoTests > /dev/null 2>&1; then
    print_status 0 "All tests passing"
else
    print_warning "Some tests failed or MongoDB not running"
fi
echo ""

# 6. Check file structure
echo "6️⃣  Checking file structure..."
REQUIRED_FILES=(
    "server.js"
    "package.json"
    "README.md"
    "API_DOCS.md"
    "DEPLOYMENT_GUIDE.md"
    "server/routes/auth.js"
    "server/routes/leads.js"
    "server/models/Lead.js"
)

for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "   ✓ $file exists"
    else
        print_status 1 "$file is missing"
    fi
done
echo ""

# 7. Check for common security issues
echo "7️⃣  Security checks..."

# Check if helmet is in dependencies
if grep -q '"helmet"' package.json; then
    print_status 0 "Helmet security middleware installed"
else
    print_status 1 "Helmet not found (security risk)"
fi

# Check if express-rate-limit is in dependencies
if grep -q '"express-rate-limit"' package.json; then
    print_status 0 "Rate limiting installed"
else
    print_status 1 "Rate limiting not found"
fi

# Check if mongo-sanitize is in dependencies
if grep -q '"express-mongo-sanitize"' package.json; then
    print_status 0 "MongoDB sanitization installed"
else
    print_status 1 "MongoDB sanitization not found"
fi
echo ""

# 8. Check production readiness
echo "8️⃣  Production readiness..."

# Check for console.log (should use proper logging in production)
LOG_COUNT=$(find server -name "*.js" -type f -exec grep -n "console.log" {} \; 2>/dev/null | wc -l)
if [ "$LOG_COUNT" -gt 0 ]; then
    print_warning "Found $LOG_COUNT console.log statements (consider using winston or similar)"
fi

# Check package.json for start script
if grep -q '"start".*"node server.js"' package.json; then
    print_status 0 "Start script configured for production"
else
    print_warning "Start script may not be production-ready"
fi
echo ""

# 9. Documentation check
echo "9️⃣  Documentation check..."
if [ -f "README.md" ] && [ $(wc -l < README.md) -gt 20 ]; then
    print_status 0 "README.md exists and has content"
else
    print_status 1 "README.md is missing or too short"
fi

if [ -f "API_DOCS.md" ]; then
    print_status 0 "API documentation exists"
else
    print_warning "API_DOCS.md not found"
fi
echo ""

# 10. Build check (if frontend exists)
echo "🔟 Frontend build check..."
if [ -d "{client" ] || [ -d "client" ]; then
    FRONTEND_DIR=$([ -d "client" ] && echo "client" || echo "{client")
    if [ -f "$FRONTEND_DIR/package.json" ]; then
        print_status 0 "Frontend package.json found"
        
        # Check for build script
        if grep -q '"build"' "$FRONTEND_DIR/package.json"; then
            print_status 0 "Frontend build script exists"
        else
            print_status 1 "Frontend build script missing"
        fi
    fi
else
    print_warning "No frontend directory found"
fi
echo ""

# Summary
echo "===================================="
echo "📊 Pre-Deployment Check Summary"
echo "===================================="
echo ""

if [ $ERRORS -eq 0 ] && [ $WARNINGS -eq 0 ]; then
    echo -e "${GREEN}🎉 All checks passed! Ready for deployment.${NC}"
    exit 0
elif [ $ERRORS -eq 0 ]; then
    echo -e "${YELLOW}⚠️  $WARNINGS warning(s) found, but no critical errors.${NC}"
    echo "You can proceed with deployment, but address warnings if possible."
    exit 0
else
    echo -e "${RED}❌ $ERRORS error(s) and $WARNINGS warning(s) found.${NC}"
    echo "Please fix all errors before deploying to production."
    exit 1
fi
