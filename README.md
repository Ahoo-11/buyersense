# BuyerSense - AI-Powered Lead Generation Platform

BuyerSense is an intelligent lead generation and buyer intent detection platform that uses AI to score leads, scrape company data, and identify high-value prospects.

## 🚀 Features

- **Lead Scoring Engine**: Multi-factor AI algorithm scores leads based on company size, industry, tech stack, buying signals, and engagement
- **Web Scraping API**: Automated company data extraction including technologies, job postings, and social media profiles
- **Real-time Dashboard**: Visualize your lead pipeline with analytics and insights
- **Payment Integration**: Stripe-powered subscription management with multiple pricing tiers
- **RESTful API**: Full-featured API for lead management and scraping operations

## 📋 Tech Stack

### Backend
- Node.js + Express.js
- MongoDB + Mongoose
- Puppeteer (web scraping)
- Stripe (payments)
- JWT (authentication)
- Cheerio (HTML parsing)

### Frontend
- React 18
- React Router
- Axios
- Chart.js (analytics)

## 🛠️ Installation

### Prerequisites
- Node.js 16+ and npm
- MongoDB (local or Atlas)
- Stripe account (for payments)

### Backend Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd buyersense
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Configure environment variables in `.env`:
   - Set `MONGODB_URI` to your MongoDB connection string
   - Add your `JWT_SECRET` (generate a secure random string)
   - Add Stripe keys from your Stripe dashboard
   - Configure other optional settings

5. Start MongoDB (if running locally):
```bash
mongod
```

6. Start the backend server:
```bash
npm run server
# or for development with auto-reload:
npm run dev
```

The server will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to client directory:
```bash
cd {client
```

2. Install dependencies:
```bash
npm install
```

3. Start the React development server:
```bash
npm start
```

The frontend will run on `http://localhost:3000`

## 🔑 API Endpoints

### Authentication
- `POST /api/auth/register` - Create new account
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get user profile (protected)

### Leads
- `GET /api/leads` - Get all leads (with filtering & pagination)
- `GET /api/leads/high-value` - Get high-value leads
- `POST /api/leads` - Create new lead

### Web Scraping
- `POST /api/scraping/company` - Scrape single company
- `POST /api/scraping/bulk` - Bulk scrape (max 10 domains)
- `GET /api/scraping/status` - Get scraping service status

### Payments
- `GET /api/payments/plans` - Get available pricing plans
- `POST /api/payments/checkout` - Create Stripe checkout session
- `GET /api/payments/checkout/:sessionId` - Verify checkout
- `POST /api/payments/portal` - Create customer portal session
- `GET /api/payments/subscription` - Get user subscription status
- `POST /api/payments/webhook` - Stripe webhook handler

## 📊 Lead Scoring Algorithm

Leads are scored on a 0-100 scale based on:

- **Company Size (25%)**: Larger companies score higher
- **Industry (20%)**: Tech, SaaS, Finance, Healthcare get higher scores
- **Tech Stack (15%)**: Modern technologies (React, AWS, etc.) increase score
- **Buying Signals (25%)**: Job postings, funding, demo requests, etc.
- **Engagement (15%)**: Email opens, clicks, website visits

Classification:
- **Hot**: 80-100 (High Priority)
- **Warm**: 60-79 (Medium Priority)
- **Cold**: 40-59 (Low Priority)
- **Unqualified**: 0-39

## 💳 Pricing Tiers

- **Starter**: $29/month - 100 leads, basic scoring
- **Professional**: $79/month - 1,000 leads, advanced features
- **Enterprise**: $199/month - Unlimited leads, custom scoring

## 🧪 Testing

### Demo Account
- Email: `demo@buyersense.com`
- Password: `password`

### Test Web Scraping
```bash
curl -X POST http://localhost:5000/api/scraping/company \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"domain": "stripe.com"}'
```

### Test Lead Creation
```bash
curl -X POST http://localhost:5000/api/leads \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "company": {
      "name": "Test Company",
      "domain": "testcompany.com",
      "industry": "technology",
      "companySize": "medium"
    },
    "technologies": ["React", "Node.js", "AWS"]
  }'
```

## 🚀 Deployment

### Backend (Railway/Render/Heroku)
1. Set environment variables in hosting platform
2. Connect MongoDB Atlas for production database
3. Configure Stripe webhook URL
4. Deploy from Git repository

### Frontend (Vercel/Netlify)
1. Build the React app:
```bash
cd {client && npm run build
```
2. Deploy the `build` directory
3. Set `REACT_APP_API_URL` environment variable

## 📝 Project Structure

```
buyersense/
├── server.js              # Express server entry point
├── package.json           # Backend dependencies
├── .env.example           # Environment variables template
├── server/
│   ├── models/
│   │   └── Lead.js        # Mongoose Lead model
│   ├── routes/
│   │   ├── auth.js        # Authentication routes
│   │   ├── leads.js       # Lead management routes
│   │   ├── scraping.js    # Web scraping routes
│   │   └── payments.js    # Stripe payment routes
│   └── services/
│       ├── leadScoring.js # Lead scoring algorithm
│       └── webScraper.js  # Web scraping service
└── {client/
    ├── package.json       # Frontend dependencies
    ├── public/            # Static assets
    └── src/
        ├── App.js         # Main React component
        ├── App.css        # Global styles
        └── pages/         # Page components
            ├── Landing.js
            ├── Dashboard.js
            ├── Login.js
            └── Pricing.js
```

## 🔒 Security Notes

- Never commit `.env` file to version control
- Use strong JWT secrets in production
- Enable Stripe webhook signature verification
- Implement rate limiting for API endpoints
- Validate and sanitize all user inputs
- Use HTTPS in production

## 🐛 Known Issues & TODOs

- [ ] Add input validation with express-validator
- [ ] Implement comprehensive error logging
- [ ] Add API documentation (Swagger/OpenAPI)
- [ ] Create admin dashboard
- [ ] Add data visualization charts
- [ ] Implement WebSocket for real-time updates
- [ ] Add email notifications
- [ ] Create mobile-responsive layouts
- [ ] Add unit and integration tests
- [ ] Implement caching layer (Redis)

## 📄 License

MIT License - feel free to use this project for learning and commercial purposes.

## 🤝 Contributing

Contributions welcome! Please open an issue or submit a pull request.

## 📧 Support

For questions or support, contact: support@buyersense.com

---

**Built with ❤️ for sales and marketing teams**
