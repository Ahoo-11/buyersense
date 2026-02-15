# BuyerSense Production Deployment Checklist

**Last Updated:** February 15, 2026  
**Status:** Pre-deployment verification

---

## ✅ Pre-Deployment Verification

### 1. Code Quality & Testing
- [x] All unit tests passing (25/25 lead scoring tests)
- [ ] Integration tests run successfully (requires MongoDB)
- [x] No critical console errors or warnings
- [x] Code linting and formatting complete
- [x] Security middleware configured (Helmet, CORS, sanitization)
- [x] Rate limiting enabled
- [x] Input validation on all endpoints

**Action:** Run `npm test` one final time before deployment

---

### 2. Environment Variables Setup

#### Required Variables (Backend)
- [ ] `MONGODB_URI` - MongoDB Atlas connection string
- [ ] `JWT_SECRET` - Strong random secret (32+ characters)
- [ ] `STRIPE_SECRET_KEY` - Live Stripe secret key
- [ ] `STRIPE_WEBHOOK_SECRET` - Stripe webhook signing secret
- [ ] `STRIPE_STARTER_PRICE_ID` - Live price ID
- [ ] `STRIPE_PRO_PRICE_ID` - Live price ID
- [ ] `STRIPE_ENTERPRISE_PRICE_ID` - Live price ID
- [ ] `FRONTEND_URL` - Production frontend URL
- [ ] `NODE_ENV=production`

#### Optional but Recommended
- [ ] `EMAIL_SERVICE` or `SMTP_HOST` - Email notifications
- [ ] `EMAIL_USER` and `EMAIL_PASSWORD` - Email credentials
- [ ] `RATE_LIMIT_MAX_REQUESTS` - API rate limit (default: 100)

#### Required Variables (Frontend)
- [ ] `REACT_APP_API_URL` - Production backend URL
- [ ] `REACT_APP_STRIPE_PUBLISHABLE_KEY` - Live Stripe publishable key

**Action:** Never commit `.env` files. Use platform environment variable settings.

---

### 3. Database Setup

#### MongoDB Atlas
- [ ] Create MongoDB Atlas account (https://cloud.mongodb.com)
- [ ] Create new cluster (M0 free tier works for MVP)
- [ ] Create database user with strong password
- [ ] Whitelist IP addresses (0.0.0.0/0 for development, restrict in production)
- [ ] Get connection string and add to `MONGODB_URI`
- [ ] Test connection with MongoDB Compass or CLI

#### Database Migration
- [ ] Run seed script for demo data (optional): `npm run seed`
- [ ] Verify database connectivity from local environment
- [ ] Create indexes for performance (optional, Mongoose auto-creates)

**Action:** Save connection string securely (password manager)

---

### 4. Stripe Setup

#### Account Configuration
- [ ] Create Stripe account or use existing
- [ ] Switch to **Live Mode** (toggle in Stripe dashboard)
- [ ] Create 3 Products with Pricing:
  - Starter: $29/month (100 leads)
  - Professional: $79/month (1,000 leads)
  - Enterprise: $199/month (unlimited)
- [ ] Copy Live Secret Key → `STRIPE_SECRET_KEY`
- [ ] Copy Live Publishable Key → `REACT_APP_STRIPE_PUBLISHABLE_KEY`

#### Webhook Configuration
- [ ] Go to Stripe Dashboard → Developers → Webhooks
- [ ] Add endpoint: `https://your-backend.com/api/payments/webhook`
- [ ] Select events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
- [ ] Copy webhook signing secret → `STRIPE_WEBHOOK_SECRET`
- [ ] Test webhook with Stripe CLI (optional)

**Action:** Use Stripe test mode first, then switch to live mode

---

### 5. Email Configuration (Optional but Recommended)

#### Gmail Setup
- [ ] Enable 2FA on Gmail account
- [ ] Generate App Password (Google Account → Security → App Passwords)
- [ ] Set `EMAIL_SERVICE=gmail`
- [ ] Set `EMAIL_USER=your-email@gmail.com`
- [ ] Set `EMAIL_PASSWORD=generated-app-password`
- [ ] Set `EMAIL_FROM=noreply@yourdomain.com`

#### Custom SMTP
- [ ] Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`
- [ ] Set `EMAIL_USER` and `EMAIL_PASSWORD`

**Action:** Test email by creating a hot lead and checking notification

---

### 6. Backend Deployment

#### Option A: Railway (Recommended)
- [ ] Sign up at https://railway.app
- [ ] Create new project
- [ ] Deploy from GitHub repository
- [ ] Add environment variables in Railway dashboard
- [ ] Set custom domain (optional): `api.buyersense.com`
- [ ] Enable automatic deployments on push
- [ ] Verify deployment: `curl https://your-backend.com/api/health`

#### Option B: Render
- [ ] Sign up at https://render.com
- [ ] Create new Web Service
- [ ] Connect GitHub repository
- [ ] Build command: `npm install`
- [ ] Start command: `npm start`
- [ ] Add environment variables
- [ ] Deploy and verify

#### Option C: Heroku
- [ ] Install Heroku CLI
- [ ] Run `heroku login`
- [ ] Run `heroku create buyersense-api`
- [ ] Push config vars: `heroku config:set KEY=value`
- [ ] Deploy: `git push heroku master`

**Action:** Choose one platform and deploy

---

### 7. Frontend Deployment

#### Vercel (Recommended for React)
- [ ] Sign up at https://vercel.com
- [ ] Import GitHub repository
- [ ] Framework preset: Create React App
- [ ] Root directory: `client`
- [ ] Build command: `npm run build`
- [ ] Output directory: `build`
- [ ] Add environment variables:
  - `REACT_APP_API_URL=https://your-backend.com/api`
  - `REACT_APP_STRIPE_PUBLISHABLE_KEY=pk_live_...`
- [ ] Deploy and get production URL
- [ ] Update `FRONTEND_URL` in backend environment

#### Netlify (Alternative)
- [ ] Sign up at https://netlify.com
- [ ] New site from Git → Select repo
- [ ] Base directory: `client`
- [ ] Build command: `npm run build`
- [ ] Publish directory: `client/build`
- [ ] Add environment variables
- [ ] Deploy

**Action:** Deploy frontend and get production URL

---

### 8. Domain & SSL (Optional)

#### Custom Domain
- [ ] Purchase domain (Namecheap, Google Domains, etc.)
- [ ] Configure DNS records:
  - `A` record for `api.yourdomain.com` → Backend IP
  - `CNAME` for `www.yourdomain.com` → Vercel/Netlify
- [ ] Update Railway/Render with custom domain
- [ ] Update Vercel/Netlify with custom domain

#### SSL Certificates
- [ ] Railway/Render/Vercel/Netlify auto-provision SSL (Let's Encrypt)
- [ ] Verify HTTPS is working
- [ ] Update all `http://` URLs to `https://`

**Action:** SSL is automatic on most platforms

---

### 9. Post-Deployment Testing

#### Critical Path Testing
- [ ] **Health check:** `curl https://your-backend.com/api/health`
- [ ] **User registration:** Create account on frontend
- [ ] **User login:** Login with created account
- [ ] **Create lead:** Add a manual lead
- [ ] **Web scraping:** Scrape a test company (e.g., `stripe.com`)
- [ ] **Lead scoring:** Verify score calculation displayed
- [ ] **Export leads:** Download CSV and JSON
- [ ] **Import leads:** Upload CSV template
- [ ] **Analytics dashboard:** View analytics page
- [ ] **Email notifications:** Trigger hot lead alert (if configured)
- [ ] **Payment flow (test mode):** Create checkout session with test card
  - Test card: `4242 4242 4242 4242`, any future date, any CVC

#### Performance Testing
- [ ] Test API response times (should be <500ms)
- [ ] Test bulk scraping (10 domains)
- [ ] Test rate limiting (exceed 100 requests in 15 min)
- [ ] Test concurrent users (optional, use k6 or Artillery)

#### Security Testing
- [ ] Verify JWT authentication on protected routes
- [ ] Test unauthorized access (should return 401)
- [ ] Verify CORS policy (only allows frontend origin)
- [ ] Check HTTPS redirect (all traffic should be HTTPS)
- [ ] Test input validation (try SQL injection, XSS)

**Action:** Complete all critical path tests before announcing launch

---

### 10. Monitoring & Logging

#### Application Monitoring
- [ ] Set up error tracking (Sentry, LogRocket, or Rollbar)
- [ ] Configure uptime monitoring (UptimeRobot, Pingdom)
- [ ] Set up log aggregation (Papertrail, Loggly)
- [ ] Create alerts for:
  - Server downtime
  - Database connection errors
  - High error rates (>5% of requests)
  - Payment webhook failures

#### Analytics
- [ ] Add Google Analytics to frontend (optional)
- [ ] Track key events (signups, purchases, scrapes)
- [ ] Set up conversion funnels

**Action:** Basic monitoring should be in place before launch

---

### 11. Documentation

#### For Users
- [ ] Landing page with clear value proposition
- [ ] Pricing page with feature comparison
- [ ] FAQ or Help Center (optional)
- [ ] Privacy Policy and Terms of Service (recommended)

#### For Developers
- [ ] `README.md` updated with production deployment steps
- [ ] `API_DOCS.md` accurate and complete
- [ ] Environment variable documentation
- [ ] Backup and recovery procedures

**Action:** Ensure users can onboard themselves

---

### 12. Backup & Disaster Recovery

#### Database Backups
- [ ] Enable MongoDB Atlas automatic backups (enabled by default)
- [ ] Configure backup retention period
- [ ] Test restore procedure once

#### Code Backups
- [ ] Code on GitHub (already done)
- [ ] Tag production releases: `git tag v1.0.0`
- [ ] Consider private repo for production (GitHub Pro)

#### Environment Secrets
- [ ] Store `.env` files securely (1Password, Bitwarden)
- [ ] Document all third-party service credentials

**Action:** Automate backups, don't rely on manual processes

---

### 13. Legal & Compliance (If Collecting User Data)

- [ ] Privacy Policy (GDPR, CCPA compliance)
- [ ] Terms of Service
- [ ] Cookie consent (if using analytics)
- [ ] Stripe Terms (automatically covered by Stripe Checkout)

**Action:** Use free templates from Termly or TermsFeed

---

### 14. Launch Preparation

#### Pre-Launch
- [ ] Create waitlist or beta signup (optional)
- [ ] Soft launch to small group (friends, beta testers)
- [ ] Collect feedback and fix critical bugs

#### Launch Day
- [ ] Announce on social media (Twitter, LinkedIn, Product Hunt)
- [ ] Submit to Product Hunt (optional)
- [ ] Post in relevant communities (Indie Hackers, Reddit)
- [ ] Email beta users and waitlist

#### Post-Launch
- [ ] Monitor error logs closely (first 48 hours)
- [ ] Respond to user feedback quickly
- [ ] Track key metrics (signups, revenue, churn)
- [ ] Iterate based on user needs

**Action:** Have a launch plan, don't just "go live"

---

## 🚀 Deployment Timeline

### Estimated Time: 2-3 Hours

1. **Database Setup** (30 min)
   - Create MongoDB Atlas cluster
   - Configure user and network access
   - Get connection string

2. **Backend Deployment** (30 min)
   - Deploy to Railway/Render
   - Configure environment variables
   - Test API health endpoint

3. **Frontend Deployment** (20 min)
   - Deploy to Vercel
   - Configure environment variables
   - Verify frontend-backend connection

4. **Stripe Configuration** (30 min)
   - Create products and pricing
   - Configure webhook endpoint
   - Test payment flow

5. **Email Setup** (15 min)
   - Configure Gmail app password
   - Test notification emails

6. **Testing & Verification** (30 min)
   - Run through critical user flows
   - Test all major features
   - Fix any deployment issues

---

## ✅ Final Pre-Launch Checklist

- [ ] All environment variables set
- [ ] Database connected and seeded
- [ ] Backend deployed and healthy
- [ ] Frontend deployed and connected
- [ ] Stripe integration working
- [ ] Email notifications sending
- [ ] All critical tests passing
- [ ] Error monitoring enabled
- [ ] Uptime monitoring configured
- [ ] Documentation complete
- [ ] Privacy policy and terms live

---

## 📞 Support Resources

- **MongoDB Atlas Support:** https://support.mongodb.com
- **Stripe Support:** https://support.stripe.com
- **Railway Support:** https://railway.app/help
- **Vercel Support:** https://vercel.com/support

---

## 🎉 You're Ready to Launch!

Once all items are checked, BuyerSense is production-ready.

**Good luck with your launch! 🚀**

---

**Built with ❤️ by Zeno AI**  
**Deployment Checklist v1.0**
