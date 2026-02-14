# BuyerSense Deployment Checklist

## Pre-Deployment Tasks

### 1. Environment Setup ✅
- [x] Create `.env.example` template
- [ ] Generate production JWT secret (32+ characters)
- [ ] Set up MongoDB Atlas production database
- [ ] Configure Stripe production keys
- [ ] Set up Wappalyzer API key (optional)

### 2. Code Quality
- [ ] Run linting: `npm run lint`
- [ ] Fix any code quality issues
- [ ] Remove console.logs from production code
- [ ] Add error handling for edge cases
- [ ] Implement input validation

### 3. Testing
- [ ] Test authentication flow (register/login)
- [ ] Test lead creation and scoring
- [ ] Test web scraping with multiple domains
- [ ] Test Stripe checkout flow (test mode)
- [ ] Test all API endpoints with Postman/Insomnia
- [ ] Test frontend on multiple browsers
- [ ] Mobile responsive testing

### 4. Security Hardening
- [ ] Enable CORS properly (restrict origins)
- [ ] Add rate limiting middleware
- [ ] Implement request validation
- [ ] Set secure HTTP headers (helmet.js)
- [ ] Enable Stripe webhook signature verification
- [ ] Review environment variable exposure
- [ ] Add HTTPS redirect in production

### 5. Database
- [ ] Create MongoDB Atlas cluster
- [ ] Configure database indexes
- [ ] Set up database backups
- [ ] Test database connection from deployment platform
- [ ] Migration strategy (if needed)

## Backend Deployment

### Option A: Railway.app
1. [ ] Create Railway account
2. [ ] Connect GitHub repository
3. [ ] Add environment variables in Railway dashboard
4. [ ] Deploy from `master` branch
5. [ ] Test deployed API endpoints
6. [ ] Configure custom domain (optional)

### Option B: Render.com
1. [ ] Create Render account
2. [ ] Create new Web Service
3. [ ] Connect repository
4. [ ] Set build command: `npm install`
5. [ ] Set start command: `npm start`
6. [ ] Add environment variables
7. [ ] Deploy and test

### Option C: Heroku
1. [ ] Install Heroku CLI
2. [ ] `heroku create buyersense-api`
3. [ ] `heroku config:set <ENV_VARS>`
4. [ ] `git push heroku master`
5. [ ] `heroku logs --tail` (monitor)

## Frontend Deployment

### Option A: Vercel
1. [ ] Create Vercel account
2. [ ] Import Git repository
3. [ ] Set root directory to `{client`
4. [ ] Add environment variables:
   - `REACT_APP_API_URL=https://your-backend-url.com`
5. [ ] Deploy
6. [ ] Test production build

### Option B: Netlify
1. [ ] Create Netlify account
2. [ ] Connect repository
3. [ ] Set build settings:
   - Base directory: `{client`
   - Build command: `npm run build`
   - Publish directory: `{client/build`
4. [ ] Add environment variables
5. [ ] Deploy and test

## Post-Deployment

### 1. Stripe Configuration
- [ ] Create production Stripe products and prices
- [ ] Update price IDs in environment variables
- [ ] Configure webhook endpoint in Stripe dashboard
- [ ] Test webhook delivery
- [ ] Enable 3D Secure / strong customer authentication

### 2. Monitoring & Logging
- [ ] Set up error tracking (Sentry, LogRocket)
- [ ] Configure uptime monitoring (UptimeRobot, Pingdom)
- [ ] Set up log aggregation
- [ ] Create alerts for critical errors
- [ ] Monitor API response times

### 3. DNS & Domain
- [ ] Purchase domain (buyersense.com)
- [ ] Configure DNS records
- [ ] Set up SSL certificate (auto with Vercel/Netlify)
- [ ] Test HTTPS connection
- [ ] Configure www redirect

### 4. Marketing & Launch
- [ ] Create landing page content
- [ ] Add analytics (Google Analytics, Plausible)
- [ ] Set up email service (SendGrid, Mailgun)
- [ ] Create pricing page copy
- [ ] Add social media links
- [ ] Prepare launch announcement

### 5. Documentation
- [ ] API documentation (Swagger/Postman)
- [ ] User guide
- [ ] FAQ section
- [ ] Terms of Service
- [ ] Privacy Policy

### 6. Performance Optimization
- [ ] Enable gzip compression
- [ ] Optimize images
- [ ] Implement lazy loading
- [ ] Add CDN for static assets
- [ ] Database query optimization
- [ ] Implement caching (Redis)

### 7. Backup & Disaster Recovery
- [ ] Automated database backups
- [ ] Code repository backup
- [ ] Document rollback procedure
- [ ] Test backup restoration
- [ ] Create incident response plan

## Launch Checklist

- [ ] All tests passing
- [ ] Production environment configured
- [ ] Database seeded (if needed)
- [ ] Payment processing tested
- [ ] Email notifications working
- [ ] Analytics tracking verified
- [ ] Error monitoring active
- [ ] Backup systems in place
- [ ] Team access configured
- [ ] Launch announcement ready

## Post-Launch Monitoring (First Week)

- [ ] Monitor error rates daily
- [ ] Check payment processing
- [ ] Review user feedback
- [ ] Track conversion rates
- [ ] Monitor server performance
- [ ] Review security logs
- [ ] Update documentation based on user questions

---

**Estimated Time to Production:** 2-3 days for experienced developer

**Priority:** High items first, then optimize
