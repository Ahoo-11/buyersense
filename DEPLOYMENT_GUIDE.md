# BuyerSense Deployment Guide

Complete guide for deploying BuyerSense MVP to production.

## 📋 Pre-Deployment Checklist

### Required Accounts
- [ ] MongoDB Atlas account (free tier available)
- [ ] Stripe account (test & live keys)
- [ ] Railway/Render/Heroku account (backend hosting)
- [ ] Vercel/Netlify account (frontend hosting)
- [ ] Domain name (optional, recommended)

### Security Requirements
- [ ] Generate strong JWT secret (32+ characters)
- [ ] Obtain Stripe live API keys
- [ ] Set up Stripe webhook endpoint
- [ ] Configure MongoDB Atlas IP whitelist
- [ ] Enable HTTPS/SSL certificates

---

## 🗄️ Database Setup (MongoDB Atlas)

### 1. Create MongoDB Atlas Cluster

1. Visit [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create new project: "BuyerSense"
3. Build a cluster (FREE M0 tier)
   - Provider: AWS / Google Cloud / Azure
   - Region: Choose closest to your users
   - Cluster Name: `buyersense-prod`

### 2. Configure Database Access

1. **Database Access** → **Add New Database User**
   - Username: `buyersense_app`
   - Password: Generate secure password (save it!)
   - Database User Privileges: `Read and write to any database`

2. **Network Access** → **Add IP Address**
   - For development: Add your IP
   - For production: Add `0.0.0.0/0` (allow from anywhere)
   - Or add specific hosting provider IPs

### 3. Get Connection String

1. Click **Connect** on your cluster
2. Choose **Connect your application**
3. Driver: Node.js, Version: 4.1 or later
4. Copy connection string:
   ```
   mongodb+srv://buyersense_app:<password>@buyersense-prod.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
5. Replace `<password>` with your database user password
6. Add database name: `buyersense` before the `?`

Final format:
```
mongodb+srv://buyersense_app:YOUR_PASSWORD@buyersense-prod.xxxxx.mongodb.net/buyersense?retryWrites=true&w=majority
```

---

## 💳 Stripe Configuration

### 1. Get API Keys

1. Visit [dashboard.stripe.com](https://dashboard.stripe.com)
2. Toggle to **Live mode** (top right, switch from Test)
3. Developers → API keys
4. Copy:
   - **Publishable key**: `pk_live_...`
   - **Secret key**: `sk_live_...` (keep this secure!)

### 2. Create Products & Prices

1. Products → **Add product**

**Starter Plan:**
- Name: `BuyerSense Starter`
- Description: `100 leads per month with basic scoring`
- Pricing: Recurring, $29/month
- Copy the Price ID: `price_xxxxx`

**Professional Plan:**
- Name: `BuyerSense Professional`
- Description: `1,000 leads with advanced features`
- Pricing: Recurring, $79/month
- Copy the Price ID: `price_xxxxx`

**Enterprise Plan:**
- Name: `BuyerSense Enterprise`
- Description: `Unlimited leads with custom scoring`
- Pricing: Recurring, $199/month
- Copy the Price ID: `price_xxxxx`

### 3. Configure Webhook

1. Developers → Webhooks → **Add endpoint**
2. Endpoint URL: `https://YOUR_API_DOMAIN.com/api/payments/webhook`
3. Listen to events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
4. Copy **Signing secret**: `whsec_xxxxx`

---

## 🚀 Backend Deployment (Railway)

### Option A: Railway (Recommended)

1. **Sign up** at [railway.app](https://railway.app)
2. **New Project** → **Deploy from GitHub repo**
3. Select `buyersense` repository
4. Railway auto-detects Node.js

**Environment Variables:**
```bash
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://buyersense_app:PASSWORD@cluster.mongodb.net/buyersense
JWT_SECRET=your-super-secure-random-jwt-secret-min-32-chars
STRIPE_SECRET_KEY=sk_live_xxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxx
STRIPE_STARTER_PRICE_ID=price_xxxxx
STRIPE_PRO_PRICE_ID=price_xxxxx
STRIPE_ENTERPRISE_PRICE_ID=price_xxxxx
FRONTEND_URL=https://your-frontend-domain.vercel.app
```

5. **Deploy** → Railway builds and starts server
6. Get your Railway URL: `https://buyersense-production.up.railway.app`
7. Update Stripe webhook URL to use this domain

### Option B: Render

1. Sign up at [render.com](https://render.com)
2. **New Web Service** → Connect GitHub repo
3. Settings:
   - Name: `buyersense-api`
   - Environment: `Node`
   - Build Command: `npm install`
   - Start Command: `npm start`
4. Add same environment variables as above
5. Deploy

### Option C: Heroku

```bash
# Install Heroku CLI
heroku login
heroku create buyersense-api

# Set environment variables
heroku config:set NODE_ENV=production
heroku config:set MONGODB_URI=mongodb+srv://...
heroku config:set JWT_SECRET=...
heroku config:set STRIPE_SECRET_KEY=...
# ... (set all other vars)

# Deploy
git push heroku main

# Open app
heroku open
```

---

## 🌐 Frontend Deployment (Vercel)

### 1. Build Configuration

Create `vercel.json` in `{client/` directory:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "build",
  "devCommand": "npm start",
  "env": {
    "REACT_APP_API_URL": "https://YOUR_BACKEND_URL.com"
  }
}
```

### 2. Deploy to Vercel

**Via Web UI:**
1. Visit [vercel.com](https://vercel.com)
2. **Import Project** → Select GitHub repo
3. Root Directory: `{client`
4. Framework Preset: Create React App
5. Environment Variables:
   - `REACT_APP_API_URL`: Your Railway/Render backend URL
6. **Deploy**

**Via CLI:**
```bash
cd {client
npm install -g vercel
vercel login
vercel --prod
```

### 3. Configure Domain (Optional)

1. Vercel Dashboard → Your Project → Settings → Domains
2. Add custom domain: `app.buyersense.com`
3. Update DNS settings (Vercel provides instructions)

---

## 🔒 Security Hardening

### Backend Security

1. **Enable Helmet.js** (already configured in server.js)
2. **Rate Limiting** (already configured)
3. **CORS**: Update allowed origins in production
   ```javascript
   // server.js
   const corsOptions = {
     origin: process.env.FRONTEND_URL,
     credentials: true
   };
   app.use(cors(corsOptions));
   ```

4. **Environment Variables**: Never commit `.env` to Git
5. **MongoDB**: Enable authentication, use strong passwords
6. **Stripe**: Use webhook signatures for verification

### Frontend Security

1. **Environment Variables**: Never expose secret keys in client
2. **HTTPS Only**: Enforce SSL on production domains
3. **Content Security Policy**: Add headers to prevent XSS

---

## 📊 Monitoring & Logging

### Error Tracking (Optional)

**Add Sentry for error tracking:**

```bash
npm install @sentry/node @sentry/tracing
```

In `server.js`:
```javascript
const Sentry = require('@sentry/node');
Sentry.init({ dsn: process.env.SENTRY_DSN });
```

### Performance Monitoring

**Railway/Render**: Built-in metrics dashboard
**MongoDB Atlas**: Performance tab shows slow queries

### Health Checks

Set up monitoring on `/api/health` endpoint:
- UptimeRobot (free)
- Pingdom
- StatusCake

---

## 🧪 Testing Production

### Backend Tests

```bash
# Test health endpoint
curl https://YOUR_API_URL.com/api/health

# Test auth registration
curl -X POST https://YOUR_API_URL.com/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@example.com","password":"Test123","company":"TestCo"}'

# Test pricing plans
curl https://YOUR_API_URL.com/api/payments/plans
```

### Frontend Tests

1. Open `https://YOUR_FRONTEND_URL.com`
2. Sign up for new account
3. Navigate dashboard
4. Test scraping functionality
5. Verify Stripe checkout flow (use test card: `4242 4242 4242 4242`)

---

## 🔄 Continuous Deployment

### Auto-Deploy on Git Push

**Railway/Vercel**: Automatically deploy on push to `main` branch

**GitHub Actions** (alternative):

Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy to Railway
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
        run: railway up
```

---

## 📝 Post-Deployment Checklist

- [ ] Backend health endpoint responding
- [ ] Frontend loads and connects to API
- [ ] User registration works
- [ ] Login authentication works
- [ ] Lead creation and scoring works
- [ ] Web scraping functional
- [ ] Stripe checkout creates session
- [ ] Stripe webhook receives events
- [ ] MongoDB stores data correctly
- [ ] Error logging configured
- [ ] Domain DNS configured (if applicable)
- [ ] SSL certificates valid
- [ ] Rate limiting active
- [ ] CORS properly configured

---

## 🐛 Troubleshooting

### Common Issues

**"Cannot connect to MongoDB"**
- Check connection string format
- Verify database user password
- Check Network Access IP whitelist

**"Stripe webhook not working"**
- Verify webhook URL is correct
- Check webhook signing secret
- Ensure events are selected

**"CORS errors in browser"**
- Update `FRONTEND_URL` in backend env
- Check CORS configuration in server.js

**"500 Internal Server Error"**
- Check server logs (Railway/Render dashboard)
- Verify all environment variables are set
- Check MongoDB connection

---

## 📞 Support Resources

- MongoDB Atlas: [docs.mongodb.com](https://docs.mongodb.com)
- Stripe Docs: [stripe.com/docs](https://stripe.com/docs)
- Railway Docs: [docs.railway.app](https://docs.railway.app)
- Vercel Docs: [vercel.com/docs](https://vercel.com/docs)

---

**Deployment complete! 🎉**

Monitor your logs, set up analytics, and iterate based on user feedback.
