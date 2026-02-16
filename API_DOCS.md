# BuyerSense API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### Rate Limits
- General API: 100 requests per 15 minutes
- Authentication: 5 requests per 15 minutes
- Web Scraping: 50 requests per hour

---

## Endpoints

### Health & Status

#### GET /api/health
Check API health and database status.

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2024-02-14T22:30:00.000Z",
  "uptime": 3600,
  "environment": "development",
  "database": "connected"
}
```

#### GET /api
Get API information and available endpoints.

---

### Authentication

#### POST /api/auth/register
Create a new user account.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "company": "Acme Inc"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

#### POST /api/auth/login
Authenticate and receive JWT token.

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

#### GET /api/auth/profile
Get current user profile (protected).

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "id": "507f1f77bcf86cd799439011",
  "name": "John Doe",
  "email": "john@example.com",
  "company": "Acme Inc",
  "subscription": {
    "plan": "professional",
    "status": "active"
  }
}
```

---

### Leads Management

#### GET /api/leads
Get all leads with optional filtering and pagination.

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Results per page (default: 20, max: 100)
- `classification` (string): Filter by classification (hot/warm/cold/unqualified)
- `industry` (string): Filter by industry
- `minScore` (number): Minimum score (0-100)
- `sortBy` (string): Sort field (default: createdAt)
- `order` (string): Sort order (asc/desc, default: desc)

**Example:**
```
GET /api/leads?classification=hot&limit=10&sortBy=scoring.totalScore&order=desc
```

**Response:**
```json
{
  "leads": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "company": {
        "name": "TechCorp Inc",
        "domain": "techcorp.com",
        "industry": "technology",
        "companySize": "enterprise"
      },
      "scoring": {
        "totalScore": 87,
        "classification": "hot",
        "breakdown": {
          "companySizeScore": 25,
          "industryScore": 20,
          "techStackScore": 13,
          "buyingSignalsScore": 22,
          "engagementScore": 7
        }
      },
      "technologies": ["React", "Node.js", "AWS", "Kubernetes"],
      "buyingSignals": [
        {
          "type": "demo_request",
          "confidence": 1,
          "detected": "2024-02-14T10:30:00.000Z"
        }
      ],
      "createdAt": "2024-02-14T08:00:00.000Z",
      "updatedAt": "2024-02-14T10:30:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalLeads": 87,
    "limit": 20
  }
}
```

#### GET /api/leads/high-value
Get high-value leads (hot classification with score > 80).

**Response:**
Same format as GET /api/leads

#### POST /api/leads
Create a new lead (protected).

**Request Body:**
```json
{
  "company": {
    "name": "StartupXYZ",
    "domain": "startupxyz.io",
    "industry": "saas",
    "companySize": "medium"
  },
  "technologies": ["React", "GraphQL", "AWS"],
  "buyingSignals": [
    {
      "type": "pricing_inquiry",
      "confidence": 0.8
    }
  ],
  "engagement": {
    "emailOpens": 5,
    "emailClicks": 2,
    "websiteVisits": 8
  }
}
```

**Response:**
```json
{
  "_id": "507f1f77bcf86cd799439012",
  "company": { ... },
  "scoring": {
    "totalScore": 72,
    "classification": "warm",
    "breakdown": { ... }
  },
  "createdAt": "2024-02-14T22:30:00.000Z"
}
```

---

### Web Scraping

#### POST /api/scraping/company
Scrape data from a single company website.

**Request Body:**
```json
{
  "domain": "stripe.com"
}
```

**Response:**
```json
{
  "domain": "stripe.com",
  "companyName": "Stripe",
  "technologies": ["React", "Node.js", "AWS", "Kubernetes"],
  "socialProfiles": {
    "twitter": "https://twitter.com/stripe",
    "linkedin": "https://linkedin.com/company/stripe"
  },
  "metadata": {
    "scrapedAt": "2024-02-14T22:30:00.000Z",
    "success": true
  }
}
```

#### POST /api/scraping/bulk
Bulk scrape multiple domains (max 10 per request).

**Request Body:**
```json
{
  "domains": ["stripe.com", "shopify.com", "salesforce.com"]
}
```

**Response:**
```json
{
  "results": [
    {
      "domain": "stripe.com",
      "status": "success",
      "data": { ... }
    },
    {
      "domain": "shopify.com",
      "status": "success",
      "data": { ... }
    },
    {
      "domain": "salesforce.com",
      "status": "failed",
      "error": "Timeout"
    }
  ],
  "summary": {
    "total": 3,
    "successful": 2,
    "failed": 1
  }
}
```

#### GET /api/scraping/status
Get scraping service status.

**Response:**
```json
{
  "status": "operational",
  "activeJobs": 2,
  "queuedJobs": 5,
  "lastScraped": "2024-02-14T22:25:00.000Z"
}
```

---

### Payments (DodoPayments Integration)

#### GET /api/payments/plans
Get available pricing plans.

**Response:**
```json
{
  "plans": [
    {
      "id": "starter",
      "name": "Starter",
      "price": 29,
      "currency": "USD",
      "interval": "month",
      "features": [
        "100 leads per month",
        "Basic lead scoring",
        "Email support"
      ]
    },
    {
      "id": "professional",
      "name": "Professional",
      "price": 79,
      "currency": "USD",
      "interval": "month",
      "features": [
        "1,000 leads per month",
        "Advanced lead scoring",
        "Web scraping API",
        "Priority support"
      ]
    },
    {
      "id": "enterprise",
      "name": "Enterprise",
      "price": 199,
      "currency": "USD",
      "interval": "month",
      "features": [
        "Unlimited leads",
        "Custom scoring models",
        "Dedicated account manager",
        "24/7 support"
      ]
    }
  ]
}
```

#### POST /api/payments/checkout
Create DodoPayments checkout session (protected).

**Request Body:**
```json
{
  "planId": "professional"
}
```

**Response:**
```json
{
  "sessionId": "cs_test_a1b2c3d4...",
  "url": "https://checkout.dodopayments.com/session/cs_test_a1b2c3d4..."
}
```

#### GET /api/payments/checkout/:sessionId
Verify checkout session status.

**Response:**
```json
{
  "status": "complete",
  "subscription": {
    "id": "sub_1234567890",
    "plan": "professional",
    "status": "active"
  }
}
```

#### POST /api/payments/portal
Create customer portal session (protected).

**Response:**
```json
{
  "url": "https://portal.dodopayments.com/session/..."
}
```

#### GET /api/payments/subscription
Get current user subscription status (protected).

**Response:**
```json
{
  "subscription": {
    "id": "sub_1234567890",
    "plan": "professional",
    "status": "active",
    "currentPeriodEnd": "2024-03-14T22:30:00.000Z",
    "cancelAtPeriodEnd": false
  },
  "usage": {
    "leadsThisMonth": 234,
    "leadsLimit": 1000,
    "scrapingCallsThisMonth": 45,
    "scrapingLimit": 500
  }
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "status": "error",
  "message": "Error description",
  "timestamp": "2024-02-14T22:30:00.000Z"
}
```

### Common HTTP Status Codes

- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid request data
- `401 Unauthorized` - Missing or invalid authentication
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `429 Too Many Requests` - Rate limit exceeded
- `500 Internal Server Error` - Server error

### Validation Errors

```json
{
  "error": "Validation failed",
  "details": [
    {
      "field": "company.name",
      "message": "Company name is required"
    },
    {
      "field": "company.domain",
      "message": "Invalid domain format"
    }
  ]
}
```

---

## Webhooks

### DodoPayments Webhook

**Endpoint:** `POST /api/payments/webhook`

Receives DodoPayments events for subscription updates, payment failures, etc.

**Headers:**
```
x-dodo-signature: <signature>
```

**Supported Events:**
- `checkout.session.completed`
- `subscription.created`
- `subscription.updated`
- `subscription.deleted`
- `payment.succeeded`
- `payment.failed`

---

## Best Practices

1. **Rate Limiting**: Respect rate limits to avoid 429 errors
2. **Error Handling**: Always check response status codes
3. **Authentication**: Include JWT token in all protected requests
4. **Pagination**: Use pagination for large datasets
5. **Filtering**: Apply filters to reduce response size
6. **Caching**: Cache responses where appropriate
7. **Webhooks**: Use webhooks for real-time updates

---

## SDKs & Libraries

### JavaScript/Node.js Example

```javascript
const axios = require('axios');

const client = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Authorization': `Bearer ${YOUR_TOKEN}`,
    'Content-Type': 'application/json'
  }
});

// Create a lead
const lead = await client.post('/leads', {
  company: {
    name: 'Example Corp',
    domain: 'example.com',
    industry: 'technology',
    companySize: 'medium'
  },
  technologies: ['React', 'AWS']
});

console.log('Lead created:', lead.data);
```

---

For questions or support, contact: support@buyersense.com

---

## Export & Import Endpoints

### Export Leads to CSV
**GET** `/api/export/leads/csv`

Export leads to CSV format with optional filtering.

**Query Parameters:**
- `status` - Filter by status (new/contacted/qualified/converted/lost)
- `minScore` - Minimum lead score
- `maxScore` - Maximum lead score

**Response:** CSV file download

---

### Export Leads to JSON
**GET** `/api/export/leads/json`

Export leads to JSON format with optional filtering.

**Query Parameters:**
- `status` - Filter by status
- `minScore` - Minimum lead score
- `maxScore` - Maximum lead score

**Response:**
```json
{
  "exportDate": "2026-02-15T00:00:00.000Z",
  "totalLeads": 150,
  "leads": [...]
}
```

---

### Import Leads from CSV
**POST** `/api/import/leads/csv`

Import leads from a CSV file. Automatically scores imported leads and detects duplicates.

**Request:** Multipart form data with file upload
- Field name: `file`
- File type: CSV

**CSV Format:**
```
Company Name,Domain,Industry,Company Size,Contact Name,Contact Email,Contact Phone,Source,Buying Signals
Acme Corp,acmecorp.com,Software,100-500,John Smith,john@acmecorp.com,555-0100,referral,"hiring engineers,tech blog"
```

**Response:**
```json
{
  "success": true,
  "message": "Import completed",
  "summary": {
    "totalRows": 100,
    "successfulImports": 95,
    "duplicates": 3,
    "errors": 2
  },
  "insertedLeads": [...],
  "duplicateDomains": ["example.com"],
  "errors": [...]
}
```

---

### Download Import Template
**GET** `/api/import/template/csv`

Download a CSV template file for importing leads.

**Response:** CSV template file

---

## Analytics Endpoints

### Get Overview Analytics
**GET** `/api/analytics/overview`

Get comprehensive dashboard analytics including lead statistics, trends, and distributions.

**Response:**
```json
{
  "summary": {
    "totalLeads": 1250,
    "hotLeads": 85,
    "warmLeads": 420,
    "coldLeads": 745,
    "averageScore": 62.5,
    "conversionRate": 12.5
  },
  "leadsByStatus": {
    "new": 400,
    "contacted": 350,
    "qualified": 200,
    "converted": 150,
    "lost": 150
  },
  "topIndustries": [
    { "industry": "Software", "count": 450 },
    { "industry": "E-commerce", "count": 320 }
  ],
  "topTechnologies": [
    { "technology": "React", "count": 580 },
    { "technology": "AWS", "count": 420 }
  ],
  "conversionFunnel": [
    { "stage": "New Leads", "count": 400 },
    { "stage": "Contacted", "count": 350 },
    { "stage": "Qualified", "count": 200 },
    { "stage": "Converted", "count": 150 }
  ],
  "leadsOverTime": [
    { "date": "2026-01-15", "count": 12 },
    { "date": "2026-01-16", "count": 8 }
  ],
  "companySizeDistribution": [
    { "size": "1-50", "count": 300 },
    { "size": "51-200", "count": 450 }
  ]
}
```

---

### Get Scoring Distribution
**GET** `/api/analytics/scoring-distribution`

Get distribution of lead scores across different ranges.

**Response:**
```json
{
  "distribution": [
    { "scoreRange": "0-20", "count": 150 },
    { "scoreRange": "21-40", "count": 280 },
    { "scoreRange": "41-60", "count": 420 },
    { "scoreRange": "61-80", "count": 300 },
    { "scoreRange": "81-100", "count": 100 }
  ]
}
```

---

### Get Performance Metrics
**GET** `/api/analytics/performance`

Get performance metrics and trends over time.

**Response:**
```json
{
  "leadsThisMonth": 125,
  "leadsLastMonth": 98,
  "leadsThisWeek": 32,
  "monthOverMonthGrowth": 27,
  "totalConversions": 45,
  "averageTimeToConversion": 14.5,
  "conversionRate": 12.5
}
```

---

## Email Notifications

BuyerSense includes automatic email notifications for important events:

### Hot Lead Notifications
Automatically sends email alerts when a hot lead (score > 75) is detected.

**Configuration (.env):**
```
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@buyersense.com
```

### Weekly Summary Emails
Send weekly performance summaries to users (can be triggered manually or via cron job).

---

## Security Features

All API endpoints include the following security measures:

1. **JWT Authentication** - All protected routes require valid JWT token
2. **Rate Limiting** - API requests limited to 100/15min per IP
3. **Input Validation** - All inputs validated with express-validator
4. **MongoDB Sanitization** - Protection against NoSQL injection
5. **CORS Protection** - Configurable CORS policies
6. **Helmet Security Headers** - Industry-standard security headers
7. **XSS Protection** - Input sanitization prevents XSS attacks

---

## Error Handling

All endpoints return consistent error responses:

```json
{
  "message": "Error description",
  "error": "Technical details (development only)",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict (duplicate resource)
- `429` - Too Many Requests (rate limit)
- `500` - Internal Server Error


---

## Analytics Endpoints

### 1. Get Overview Analytics
**Endpoint:** `GET /api/analytics/overview`  
**Authentication:** Required (JWT)  
**Description:** Get comprehensive analytics for the dashboard including summary metrics, trends, and distributions.

**Response:**
```json
{
  "summary": {
    "totalLeads": 150,
    "hotLeads": 25,
    "warmLeads": 60,
    "coldLeads": 50,
    "averageScore": 62.4,
    "conversionRate": 8.7
  },
  "leadsByStatus": {
    "new": 80,
    "contacted": 40,
    "qualified": 20,
    "converted": 10,
    "lost": 0
  },
  "topIndustries": [
    { "industry": "Software", "count": 45 },
    { "industry": "E-commerce", "count": 30 }
  ],
  "topTechnologies": [
    { "technology": "React", "count": 50 },
    { "technology": "AWS", "count": 40 }
  ],
  "conversionFunnel": [
    { "stage": "New Leads", "count": 80 },
    { "stage": "Contacted", "count": 40 },
    { "stage": "Qualified", "count": 20 },
    { "stage": "Converted", "count": 10 }
  ],
  "leadsOverTime": [
    { "date": "2026-02-01", "count": 5 },
    { "date": "2026-02-02", "count": 8 }
  ],
  "companySizeDistribution": [
    { "size": "1-50", "count": 40 },
    { "size": "50-100", "count": 35 }
  ]
}
```

---

### 2. Get Scoring Distribution
**Endpoint:** `GET /api/analytics/scoring-distribution`  
**Authentication:** Required (JWT)  
**Description:** Get the distribution of lead scores across score ranges.

**Response:**
```json
{
  "distribution": [
    { "scoreRange": "0-20", "count": 10 },
    { "scoreRange": "21-40", "count": 25 },
    { "scoreRange": "41-60", "count": 50 },
    { "scoreRange": "61-80", "count": 40 },
    { "scoreRange": "81-100", "count": 25 }
  ]
}
```

---

### 3. Get Performance Metrics
**Endpoint:** `GET /api/analytics/performance`  
**Authentication:** Required (JWT)  
**Description:** Get performance metrics and growth trends.

**Response:**
```json
{
  "leadsThisMonth": 45,
  "leadsLastMonth": 38,
  "leadsThisWeek": 12,
  "monthOverMonthGrowth": 18,
  "totalConversions": 8,
  "averageTimeToConversion": 14.5,
  "conversionRate": 8.7
}
```

---

## Export Endpoints

### 1. Export Leads to CSV
**Endpoint:** `GET /api/export/leads/csv`  
**Authentication:** Required (JWT)  
**Description:** Export leads to CSV format with optional filtering.

**Query Parameters:**
- `status` (optional) - Filter by lead status (new, contacted, qualified, converted, lost)
- `minScore` (optional) - Minimum score threshold (0-100)
- `maxScore` (optional) - Maximum score threshold (0-100)

**Example Request:**
```
GET /api/export/leads/csv?status=hot&minScore=70
```

**Response:**
- Content-Type: `text/csv`
- File download: `buyersense-leads-{timestamp}.csv`

**CSV Columns:**
- Company Name
- Domain
- Industry
- Company Size
- Contact Name
- Contact Email
- Contact Phone
- Total Score
- Classification
- Priority
- Status
- Technologies
- Job Postings
- LinkedIn
- Twitter
- Created Date
- Last Updated

---

### 2. Export Leads to JSON
**Endpoint:** `GET /api/export/leads/json`  
**Authentication:** Required (JWT)  
**Description:** Export leads to JSON format with optional filtering.

**Query Parameters:**
- `status` (optional) - Filter by lead status
- `minScore` (optional) - Minimum score threshold
- `maxScore` (optional) - Maximum score threshold

**Response:**
```json
{
  "exportDate": "2026-02-15T01:05:00.000Z",
  "totalLeads": 150,
  "leads": [
    {
      "_id": "...",
      "companyName": "Acme Corp",
      "domain": "acmecorp.com",
      "scoring": { "totalScore": 85, "classification": "hot" },
      ...
    }
  ]
}
```

---

## Import Endpoints

### 1. Import Leads from CSV
**Endpoint:** `POST /api/import/leads/csv`  
**Authentication:** Required (JWT)  
**Content-Type:** `multipart/form-data`  
**Description:** Import leads from a CSV file with automatic validation, scoring, and duplicate detection.

**Request:**
- `file` (required) - CSV file upload

**Supported CSV Columns:**
- Company Name / company_name / Company (required)
- Domain / domain / Website (required)
- Industry / industry
- Company Size / company_size / Size
- Contact Name / contact_name / Name
- Contact Email / contact_email / Email
- Contact Phone / contact_phone / Phone
- Source / source
- Buying Signals / buying_signals (comma-separated)

**Response:**
```json
{
  "success": true,
  "message": "Import completed",
  "summary": {
    "totalRows": 100,
    "successfulImports": 85,
    "duplicates": 10,
    "errors": 5
  },
  "insertedLeads": [
    {
      "id": "...",
      "companyName": "Acme Corp",
      "domain": "acmecorp.com",
      "score": 75
    }
  ],
  "duplicateDomains": ["example.com", "test.com"],
  "errors": [
    {
      "line": 15,
      "error": "Missing required fields (Company Name and Domain)",
      "data": { ... }
    }
  ]
}
```

---

### 2. Download Import Template
**Endpoint:** `GET /api/import/template/csv`  
**Authentication:** Required (JWT)  
**Description:** Download a CSV template file for importing leads.

**Response:**
- Content-Type: `text/csv`
- File download: `buyersense-import-template.csv`

**Template Format:**
```csv
Company Name,Domain,Industry,Company Size,Contact Name,Contact Email,Contact Phone,Source,Buying Signals
Acme Corp,acmecorp.com,Software,100-500,John Smith,john@acmecorp.com,555-0100,referral,"hiring engineers,tech blog"
Example Inc,example.com,E-commerce,50-100,Jane Doe,jane@example.com,555-0200,linkedin,"recent funding,product launch"
```

---

## Email Notifications (Server-Side)

**Note:** Email notifications are triggered server-side and do not have public API endpoints. They are configured via environment variables.

### Configuration

Add to `.env`:
```
# Email Service Configuration
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=BuyerSense <notifications@buyersense.com>
FRONTEND_URL=https://your-frontend.com

# Optional: Custom SMTP
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
```

### Notification Types

#### 1. Hot Lead Alerts
Sent when a new lead is classified as "hot" (score > 70).

**Email Content:**
- Lead company name and score
- Contact information
- Buying signals
- Tech stack
- Link to dashboard

#### 2. Weekly Summary
Sent every Monday with performance metrics.

**Email Content:**
- New leads this week
- Hot leads count
- Conversions
- Average score
- Top performing leads
- Link to dashboard

### Usage in Code

```javascript
const { sendHotLeadNotification, sendWeeklySummary } = require('./server/services/emailNotifications');

// Send hot lead alert
await sendHotLeadNotification('user@example.com', leadObject);

// Send weekly summary
await sendWeeklySummary('user@example.com', statsObject);
```

---

## Complete Endpoint Summary

### Total: 24 API Endpoints

**Authentication (3)**
- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/profile

**Leads (7)**
- GET /api/leads
- GET /api/leads/:id
- POST /api/leads
- PUT /api/leads/:id
- DELETE /api/leads/:id
- GET /api/leads/high-value
- PATCH /api/leads/:id/status

**Scraping (3)**
- POST /api/scraping/company
- POST /api/scraping/bulk
- GET /api/scraping/status

**Payments (3)**
- GET /api/payments/plans
- POST /api/payments/create-checkout
- POST /api/payments/webhook

**Analytics (3)** ✨ NEW
- GET /api/analytics/overview
- GET /api/analytics/scoring-distribution
- GET /api/analytics/performance

**Export (2)** ✨ NEW
- GET /api/export/leads/csv
- GET /api/export/leads/json

**Import (2)** ✨ NEW
- POST /api/import/leads/csv
- GET /api/import/template/csv

**Health (1)**
- GET /api/health

---

## Rate Limiting

**Authentication Endpoints:**
- 10 requests per 15 minutes per IP

**Scraping Endpoints:**
- 50 requests per hour per user
- 2-second delay between scraping operations

**Other Endpoints:**
- Standard rate limiting applies

---

## Error Handling

All endpoints follow consistent error response format:

```json
{
  "message": "Error description",
  "error": "Detailed error message (dev mode only)"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (missing/invalid token)
- `404` - Not Found
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Server Error

---

**API Documentation Updated:** February 15, 2026  
**Version:** 2.0 (Analytics, Export/Import features added)

---

## Social Listening

### Overview
Monitor social media platforms (Reddit, Twitter) for buyer intent signals. The service automatically detects high-intent prospects based on keywords, urgency signals, and budget discussions.

**Intent Score Algorithm:**
- Buyer keywords (40%): "looking for", "alternative to", "recommendation"
- Urgency signals (30%): "urgent", "asap", "this week"
- Budget mentions (20%): "pricing", "$", "cost"
- Pain points (10%): "frustrated", "problem", "issue"

**Scoring:**
- 🔥 Hot (90-100): Immediate opportunity
- ⚡ Warm (70-89): Strong interest
- 👀 Lukewarm (50-69): Potential interest
- ❄️ Cold (0-49): Low priority

---

### 1. Monitor Reddit
**Endpoint:** `GET /api/social/reddit`  
**Authentication:** Required (JWT)  
**Description:** Scan Reddit for buyer intent signals.

**Query Parameters:**
- `subreddits` (optional): Comma-separated list (default: "saas,startups,entrepreneur")
- `keywords` (optional): Comma-separated search terms (default: "CRM,lead generation,sales tool")

**Example Request:**
```bash
GET /api/social/reddit?subreddits=saas,startups&keywords=CRM,sales+software
```

**Response:**
```json
{
  "success": true,
  "platform": "reddit",
  "signals": [
    {
      "id": "reddit_abc123",
      "platform": "reddit",
      "source": "r/saas",
      "author": "startup_founder",
      "content": "Looking for a CRM alternative to Salesforce. Budget around $5k/year. Need something ASAP for our sales team.",
      "url": "https://reddit.com/r/saas/comments/abc123",
      "intentScore": 92,
      "timestamp": "2024-02-15T06:15:00.000Z",
      "signals": {
        "buyerIntent": true,
        "urgency": true,
        "budgetMentioned": true,
        "competitorMentioned": true
      },
      "extractedData": {
        "competitorName": "Salesforce",
        "budget": "$5k/year",
        "timeline": "ASAP"
      }
    }
  ],
  "count": 25,
  "metadata": {
    "subreddits": ["saas", "startups"],
    "keywords": ["CRM", "sales software"],
    "scannedAt": "2024-02-15T06:20:00.000Z"
  }
}
```

---

### 2. Monitor Twitter
**Endpoint:** `GET /api/social/twitter`  
**Authentication:** Required (JWT)  
**Description:** Scan Twitter/X for buyer intent signals.

**Query Parameters:**
- `keywords` (optional): Comma-separated search terms (default: "CRM,lead generation,sales tool")

**Example Request:**
```bash
GET /api/social/twitter?keywords=CRM+alternative,sales+software
```

**Response:**
```json
{
  "success": true,
  "platform": "twitter",
  "signals": [
    {
      "id": "twitter_xyz789",
      "platform": "twitter",
      "source": "Twitter",
      "author": "@tech_founder",
      "content": "Anyone have recommendations for a sales CRM? Looking to switch from HubSpot. Budget is flexible.",
      "url": "https://twitter.com/tech_founder/status/xyz789",
      "intentScore": 85,
      "timestamp": "2024-02-15T05:45:00.000Z",
      "signals": {
        "buyerIntent": true,
        "urgency": false,
        "budgetMentioned": true,
        "competitorMentioned": true
      },
      "extractedData": {
        "competitorName": "HubSpot",
        "budget": "flexible"
      }
    }
  ],
  "count": 15,
  "metadata": {
    "keywords": ["CRM alternative", "sales software"],
    "scannedAt": "2024-02-15T06:20:00.000Z"
  }
}
```

---

### 3. Monitor All Platforms
**Endpoint:** `GET /api/social/all`  
**Authentication:** Required (JWT)  
**Description:** Scan all available social platforms simultaneously.

**Query Parameters:**
- `subreddits` (optional): Reddit subreddits
- `keywords` (optional): Search terms (applies to all platforms)

**Example Request:**
```bash
GET /api/social/all?subreddits=saas,startups&keywords=CRM
```

**Response:**
```json
{
  "success": true,
  "platforms": ["reddit", "twitter"],
  "allSignals": [
    // Combined array of signals from all platforms
  ],
  "totalCount": 40,
  "breakdown": {
    "reddit": 25,
    "twitter": 15
  },
  "metadata": {
    "scannedAt": "2024-02-15T06:20:00.000Z"
  }
}
```

---

### 4. Check Service Status
**Endpoint:** `GET /api/social/status`  
**Authentication:** Required (JWT)  
**Description:** Check which social platforms are configured and available.

**Response:**
```json
{
  "success": true,
  "platforms": {
    "reddit": {
      "available": true,
      "configured": true,
      "mode": "live"
    },
    "twitter": {
      "available": true,
      "configured": false,
      "mode": "demo"
    },
    "discord": {
      "available": false,
      "configured": false,
      "mode": null
    }
  },
  "demoMode": false
}
```

**Notes:**
- `available: true` = Platform integration exists
- `configured: true` = API keys are set
- `mode: "live"` = Using real API
- `mode: "demo"` = Using mock data (no API keys)

---

## Lead Enrichment

### Overview
Automatically convert social signals into enriched lead records with extracted company information, inferred industry/size, and buyer signals.

**Enrichment Process:**
1. Extract company name, contact details, URLs
2. Infer industry and company size
3. Scrape website for tech stack
4. Generate buying signals from context
5. Check for duplicates
6. Create or update lead record

---

### 1. Batch Enrich Social Signals
**Endpoint:** `POST /api/enrichment/social-to-leads`  
**Authentication:** Required (JWT)  
**Description:** Convert multiple social signals into enriched lead records (max 20 per request).

**Request Body:**
```json
{
  "signals": [
    {
      "id": "reddit_abc123",
      "platform": "reddit",
      "author": "startup_founder",
      "content": "Looking for CRM at Acme Corp. Budget $5k.",
      "url": "https://reddit.com/r/saas/comments/abc123",
      "intentScore": 92
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "enriched": [
    {
      "enrichedData": {
        "companyName": "Acme Corp",
        "domain": "acmecorp.com",
        "industry": "Software",
        "companySize": "11-50",
        "contactName": "Startup Founder",
        "contactEmail": null,
        "website": "https://acmecorp.com",
        "buyingSignals": [
          "Looking for CRM alternative",
          "Budget mentioned: $5k",
          "Active on r/saas"
        ],
        "tags": ["hot-lead", "urgent", "budget-conscious"],
        "notes": "Found on Reddit r/saas. High intent (92). Budget: $5k. Timeline: urgent."
      },
      "score": 92,
      "source": "reddit-r/saas",
      "originalSignal": {
        "id": "reddit_abc123",
        "platform": "reddit",
        "url": "https://reddit.com/r/saas/comments/abc123"
      }
    }
  ],
  "count": 1,
  "processingTime": 1250
}
```

---

### 2. Auto-Scan and Create Leads
**Endpoint:** `POST /api/enrichment/auto-scan-and-create`  
**Authentication:** Required (JWT)  
**Description:** Complete automation: scan social platforms, filter high-intent signals, enrich, and create leads in one request.

**Request Body:**
```json
{
  "platform": "all",
  "subreddits": ["saas", "startups"],
  "keywords": ["CRM", "sales tool"],
  "minIntentScore": 70
}
```

**Parameters:**
- `platform`: "reddit" | "twitter" | "all"
- `subreddits` (optional): Array of Reddit subreddits
- `keywords` (optional): Array of search terms
- `minIntentScore` (default: 70): Filter signals below this score

**Response:**
```json
{
  "success": true,
  "message": "Auto-scan complete: 5 new leads created, 2 existing leads updated",
  "summary": {
    "scanned": 47,
    "highIntent": 12,
    "processed": 10,
    "created": 5,
    "updated": 2,
    "skipped": 3
  },
  "leads": [
    {
      "id": "507f1f77bcf86cd799439011",
      "companyName": "Acme Corp",
      "domain": "acmecorp.com",
      "score": 92,
      "status": "new",
      "tags": ["hot-lead", "urgent"],
      "source": "reddit-r/saas",
      "createdAt": "2024-02-15T06:25:00.000Z"
    }
  ],
  "duplicates": [
    {
      "companyName": "Example Inc",
      "existingLeadId": "507f1f77bcf86cd799439012",
      "action": "updated_buying_signals"
    }
  ],
  "processingTime": 8500
}
```

---

### 3. Enrich Single Signal
**Endpoint:** `POST /api/enrichment/single-lead`  
**Authentication:** Required (JWT)  
**Description:** Convert one social signal into an enriched lead record.

**Request Body:**
```json
{
  "signal": {
    "id": "reddit_abc123",
    "platform": "reddit",
    "author": "startup_founder",
    "content": "Looking for CRM at Acme Corp. Budget $5k.",
    "url": "https://reddit.com/r/saas/comments/abc123",
    "intentScore": 92
  }
}
```

**Response:**
```json
{
  "success": true,
  "lead": {
    "id": "507f1f77bcf86cd799439011",
    "companyName": "Acme Corp",
    "domain": "acmecorp.com",
    "industry": "Software",
    "companySize": "11-50",
    "score": 92,
    "buyingSignals": [
      "Looking for CRM alternative",
      "Budget mentioned: $5k"
    ],
    "tags": ["hot-lead", "urgent"],
    "source": "reddit-r/saas",
    "createdAt": "2024-02-15T06:25:00.000Z"
  },
  "action": "created"
}
```

**Actions:**
- `created`: New lead created
- `updated`: Existing lead updated with new signals
- `skipped`: Duplicate with no new information

---

## Social Listening + Enrichment Workflow

### Recommended Usage

**Daily Lead Generation:**
1. Auto-scan all platforms for high-intent signals
2. Filter for intent score ≥ 70
3. Automatically enrich and create leads
4. Review new leads in dashboard

**Example:**
```bash
POST /api/enrichment/auto-scan-and-create
{
  "platform": "all",
  "minIntentScore": 70
}
```

**Manual Review Workflow:**
1. Scan platforms individually
2. Review signals with UI
3. Select specific signals to convert
4. Batch enrich selected signals

**Example:**
```bash
# Step 1: Scan
GET /api/social/reddit?subreddits=saas

# Step 2: User selects signals in UI

# Step 3: Enrich selected
POST /api/enrichment/social-to-leads
{
  "signals": [selected_signal_1, selected_signal_2]
}
```

### Best Practices

1. **Rate Limiting**: Auto-scan processes max 10 leads at once to avoid rate limits
2. **Filtering**: Use minIntentScore to focus on best opportunities
3. **Duplicates**: Service automatically detects and merges duplicates
4. **API Keys**: Configure Reddit/Twitter API keys for live data; falls back to demo mode
5. **Scheduling**: Run auto-scan daily via cron for fresh leads

### Environment Variables

```env
# Reddit API (optional, free tier available)
REDDIT_CLIENT_ID=your_client_id
REDDIT_CLIENT_SECRET=your_client_secret

# Twitter API v2 (optional, requires developer account)
TWITTER_BEARER_TOKEN=your_bearer_token

# Future: Discord
DISCORD_BOT_TOKEN=your_bot_token
```

**Note:** Without API keys, services work in demo mode with realistic mock data for testing.

---


---

## Social Listening

### GET /api/social/reddit
Monitor Reddit for buyer intent signals.

**Query Parameters:**
```
?subreddits=saas,startups&keywords=CRM,lead+generation&limit=20
```

**Response:**
```json
{
  "success": true,
  "platform": "reddit",
  "signals": [
    {
      "id": "post_123",
      "platform": "reddit",
      "source": "r/saas",
      "author": "john_startup",
      "content": "Looking for a CRM alternative to Salesforce, budget $500/mo",
      "url": "https://reddit.com/r/saas/...",
      "timestamp": "2026-02-15T08:00:00.000Z",
      "intentScore": 92,
      "signals": {
        "buyerIntent": true,
        "urgency": "high",
        "budget": 500
      }
    }
  ],
  "count": 15
}
```

### GET /api/social/twitter
Monitor Twitter for buyer intent signals.

**Query Parameters:**
```
?keywords=need+CRM&limit=20
```

### GET /api/social/all
Monitor all platforms simultaneously.

**Query Parameters:**
```
?subreddits=saas,startups&keywords=CRM&limit=50
```

### GET /api/social/status
Check social listening service status and configuration.

**Response:**
```json
{
  "success": true,
  "platforms": {
    "reddit": {
      "configured": true,
      "demo": false
    },
    "twitter": {
      "configured": false,
      "demo": true
    }
  }
}
```

---

## Lead Enrichment

### POST /api/enrichment/social-to-leads
Convert social signals to enriched leads (batch).

**Request Body:**
```json{
  "signals": [
    {
      "id": "post_123",
      "platform": "reddit",
      "author": "john_startup",
      "content": "Looking for CRM...",
      "url": "https://...",
      "intentScore": 92
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "enriched": 5,
  "failed": 0,
  "data": [
    {
      "companyName": "Acme Corp",
      "contactName": "John Doe",
      "email": "john@acme.com",
      "industry": "SaaS",
      "companySize": "11-50",
      "buyingSignals": ["competitor research", "budget mentioned"],
      "source": "reddit",
      "intentScore": 92
    }
  ]
}
```

### POST /api/enrichment/auto-scan-and-create
Full automation: scan social platforms → filter high-intent → enrich → create leads.

**Request Body:**
```json
{
  "platform": "all",
  "subreddits": ["saas", "startups"],
  "keywords": ["CRM", "lead generation"],
  "minIntentScore": 70
}
```

**Response:**
```json
{
  "success": true,
  "message": "Auto-scan complete: 5 new leads created, 2 existing leads updated",
  "summary": {
    "scanned": 47,
    "highIntent": 12,
    "processed": 10,
    "created": 5,
    "updated": 2,
    "skipped": 3
  },
  "leads": [...]
}
```

### POST /api/enrichment/single-lead
Convert a single social signal to a lead.

**Request Body:**
```json
{
  "signal": {
    "id": "post_123",
    "platform": "reddit",
    "content": "...",
    "intentScore": 92
  }
}
```

---

## Payments & Subscriptions

### GET /api/payments/plans
Get available subscription plans.

**Response:**
```json
{
  "success": true,
  "plans": {
    "starter": {
      "name": "Starter",
      "price": 29,
      "features": ["100 leads/month", "Basic scoring", ...]
    },
    "professional": {
      "name": "Professional",
      "price": 79,
      "features": ["1,000 leads/month", "Advanced AI", ...]
    },
    "enterprise": {
      "name": "Enterprise",
      "price": 199,
      "features": ["Unlimited leads", "Custom scoring", ...]
    }
  }
}
```

### POST /api/payments/checkout
Create DodoPayments checkout session (protected).

**Request Body:**
```json
{
  "planId": "professional",
  "successUrl": "https://yourdomain.com/success",
  "cancelUrl": "https://yourdomain.com/pricing"
}
```

**Response:**
```json
{
  "success": true,
  "url": "https://checkout.dodopayments.com/...",
  "sessionId": "cs_test_...",
  "plan": {...}
}
```

### GET /api/payments/checkout/:sessionId
Verify checkout session status (protected).

### GET /api/payments/subscription
Get current user subscription (protected).

**Response:**
```json
{
  "success": true,
  "subscription": {
    "plan": "professional",
    "status": "active",
    "currentPeriodEnd": "2026-03-15T00:00:00.000Z",
    "cancelAtPeriodEnd": false
  }
}
```

### POST /api/payments/cancel
Cancel subscription at period end (protected).

**Request Body:**
```json
{
  "subscriptionId": "sub_..."
}
```

### GET /api/payments/usage
Get current usage and quota limits (protected).

**Response:**
```json
{
  "success": true,
  "usage": {
    "leadsThisMonth": 47,
    "scrapingRequestsToday": 12,
    "plan": "professional",
    "limits": {
      "leads": 1000,
      "scrapingDaily": 100
    },
    "percentUsed": {
      "leads": 4.7,
      "scraping": 12
    }
  }
}
```

### POST /api/payments/webhook
DodoPayments webhook handler (do not call directly - configured in DodoPayments dashboard).

---

## Demo Mode

Many endpoints support **demo mode** when API keys are not configured:

- **Social Listening:** Returns mock high-intent signals
- **Payments:** Returns demo subscription data
- **Web Scraping:** Uses mock data for testing

This allows full feature testing without external services.

To enable live mode, configure environment variables:
```env
# DodoPayments
DODO_PAYMENTS_API_KEY=your_api_key_here
DODO_PAYMENTS_WEBHOOK_SECRET=your_webhook_secret_here
DODO_PAYMENTS_ENVIRONMENT=test_mode
DODO_STARTER_PRODUCT_ID=your_starter_product_id
DODO_PRO_PRODUCT_ID=your_pro_product_id
DODO_ENTERPRISE_PRODUCT_ID=your_enterprise_product_id

# Reddit
REDDIT_CLIENT_ID=your_client_id
REDDIT_CLIENT_SECRET=your_client_secret

# Twitter
TWITTER_BEARER_TOKEN=your_bearer_token
```

---

## Error Handling

All endpoints return consistent error format:

```json
{
  "success": false,
  "error": "Error message here",
  "details": {} // Optional additional context
}
```

Common HTTP status codes:
- `200` - Success
- `400` - Bad request (invalid parameters)
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not found
- `429` - Rate limit exceeded
- `500` - Internal server error

---

## Best Practices

1. **Authentication:** Always include JWT token in Authorization header for protected endpoints
2. **Rate Limiting:** Respect rate limits (100 req/15min general, 50/hr for scraping)
3. **Pagination:** Use limit/offset for large result sets
4. **Validation:** Check response.success before processing data
5. **Demo Mode:** Test features without API keys, then configure for production
6. **Webhooks:** Configure DodoPayments webhooks for subscription events
7. **Error Handling:** Always handle errors gracefully
8. **HTTPS:** Use HTTPS in production for secure token transmission

---

**API Version:** 1.0.0  
**Last Updated:** February 15, 2026  
**Base URL:** http://localhost:5000/api (dev) | https://yourdomain.com/api (prod)

For support: support@buyersense.com

---

## Webhook Notifications

### Overview
BuyerSense can send real-time HTTP webhooks to external systems when important events occur. Webhooks enable integrations with CRMs, messaging platforms, automation tools, and custom systems.

**Supported Event Types:**
- `lead.created` - New high-intent lead detected
- `signals.high_intent` - Multiple buyer signals found
- `lead.score_updated` - Lead score changed
- `leads.bulk_import` - CSV import completed
- `enrichment.complete` - Enrichment job finished
- `webhook.test` - Configuration verification

**Platform Integrations:**
- Generic HTTP webhooks (POST JSON)
- Slack (incoming webhooks)
- Discord (webhook URLs)
- Zapier (catch hooks)
- Make/Integromat
- Custom systems

---

### POST /api/webhooks/configure
Configure webhook URLs for your account.

**Authentication:** Required (JWT)

**Request Body:**
```json
{
  "webhooks": [
    {
      "url": "https://hooks.slack.com/services/YOUR/WEBHOOK/URL",
      "events": ["lead.created", "signals.high_intent"],
      "enabled": true,
      "name": "Sales Slack Channel",
      "platform": "slack"
    },
    {
      "url": "https://discord.com/api/webhooks/YOUR/WEBHOOK/URL",
      "events": ["lead.created"],
      "enabled": true,
      "name": "Sales Discord",
      "platform": "discord"
    },
    {
      "url": "https://your-api.com/webhooks/buyersense",
      "events": ["lead.created", "lead.score_updated"],
      "enabled": true,
      "name": "CRM Integration",
      "platform": "generic",
      "secret": "your-hmac-secret"
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "webhooks": [
    {
      "id": "wh_abc123",
      "url": "https://hooks.slack.com/...",
      "events": ["lead.created", "signals.high_intent"],
      "enabled": true,
      "name": "Sales Slack Channel",
      "platform": "slack",
      "createdAt": "2026-02-15T10:00:00Z"
    }
  ]
}
```

---

### POST /api/webhooks/test
Send a test webhook to verify configuration.

**Authentication:** Required (JWT)

**Request Body:**
```json
{
  "webhookId": "wh_abc123"
}
```

**Response:**
```json
{
  "success": true,
  "status": 200,
  "response": {
    "ok": true
  },
  "latencyMs": 142
}
```

---

### GET /api/webhooks/logs
Retrieve webhook delivery logs.

**Authentication:** Required (JWT)

**Query Parameters:**
- `webhookId` (optional) - Filter by webhook ID
- `event` (optional) - Filter by event type
- `status` (optional) - Filter by status (success/failed)
- `limit` (optional) - Max results (default: 50)

**Response:**
```json
{
  "logs": [
    {
      "id": "log_xyz789",
      "webhookId": "wh_abc123",
      "event": "lead.created",
      "status": "success",
      "statusCode": 200,
      "attempt": 1,
      "latencyMs": 156,
      "timestamp": "2026-02-15T10:30:00Z",
      "payload": {
        "event": "lead.created",
        "data": { "id": "...", "company": "Acme Corp" }
      }
    }
  ],
  "total": 247
}
```

---

### Webhook Payload Formats

#### Event: lead.created
Sent when a new high-intent lead is created.

```json
{
  "event": "lead.created",
  "timestamp": "2026-02-15T10:30:00Z",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "company": "Acme Corp",
    "domain": "acme.com",
    "score": 87,
    "classification": "hot",
    "source": "reddit",
    "socialSignal": {
      "platform": "reddit",
      "content": "Looking for a CRM alternative to HubSpot...",
      "intentScore": 85,
      "url": "https://reddit.com/r/saas/comments/..."
    },
    "tags": ["hot-lead", "urgent", "competitor-research"],
    "createdAt": "2026-02-15T10:25:00Z"
  }
}
```

#### Event: signals.high_intent
Sent when multiple high-intent buyer signals are detected.

```json
{
  "event": "signals.high_intent",
  "timestamp": "2026-02-15T10:30:00Z",
  "count": 5,
  "metadata": {
    "platforms": ["reddit", "twitter"],
    "avgIntentScore": 76.4
  },
  "data": [
    {
      "platform": "reddit",
      "content": "Anyone recommend a good CRM for small business?",
      "intentScore": 78,
      "author": "user123",
      "url": "https://reddit.com/...",
      "signals": ["buyer_keywords", "question"]
    }
  ]
}
```

#### Event: lead.score_updated
Sent when a lead's score changes significantly (>10 points).

```json
{
  "event": "lead.score_updated",
  "timestamp": "2026-02-15T10:30:00Z",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "company": "Acme Corp",
    "oldScore": 65,
    "newScore": 87,
    "scoreDelta": 22,
    "oldClassification": "warm",
    "newClassification": "hot"
  }
}
```

#### Event: leads.bulk_import
Sent when a CSV import completes.

```json
{
  "event": "leads.bulk_import",
  "timestamp": "2026-02-15T10:30:00Z",
  "data": {
    "total": 100,
    "created": 87,
    "updated": 13,
    "failed": 0,
    "errors": []
  }
}
```

#### Event: enrichment.complete
Sent when an automated enrichment job finishes.

```json
{
  "event": "enrichment.complete",
  "timestamp": "2026-02-15T10:30:00Z",
  "data": {
    "signalsScanned": 20,
    "leadsCreated": 5,
    "leadsUpdated": 2,
    "platforms": ["reddit", "twitter"],
    "topLeads": [
      {
        "company": "Acme Corp",
        "score": 87,
        "classification": "hot"
      }
    ]
  }
}
```

---

### Slack Integration

BuyerSense automatically formats webhooks for Slack's incoming webhook format.

**Configuration:**
1. Create incoming webhook in Slack: https://api.slack.com/messaging/webhooks
2. Add webhook URL to BuyerSense with `platform: "slack"`
3. Select events to receive

**Slack Message Format:**
- Color-coded attachments (red=hot, orange=warm, gray=cold)
- Company name, score, source
- Signal content preview
- Platform badge
- Timestamped

**Example Slack Message:**
```
🎯 New HOT Lead Detected!

Company: Acme Corp
Score: 87/100
Source: reddit
Classification: HOT

Signal: Looking for a CRM alternative to HubSpot for small business. Need something affordable with good automation...

Platform: reddit

BuyerSense • 10:30 AM
```

---

### Discord Integration

BuyerSense formats webhooks as Discord embeds with rich formatting.

**Configuration:**
1. Create webhook in Discord channel settings
2. Copy webhook URL
3. Add to BuyerSense with `platform: "discord"`

**Discord Embed Format:**
- Color-coded embed (red/orange/gray)
- Title with classification
- Company, score, source fields
- Signal content in description
- Clickable URL (when available)
- Timestamp

**Example Discord Embed:**
```
🎯 New HOT Lead
[Acme Corp]

Looking for a CRM alternative to HubSpot for small business...

Company: Acme Corp
Score: 87/100
Source: reddit

BuyerSense • Today at 10:30 AM
```

---

### Security

#### HMAC Signature Verification

For generic webhooks (non-Slack/Discord), BuyerSense can include an HMAC signature for verification.

**Configuration:**
Add a `secret` field when configuring your webhook:
```json
{
  "url": "https://your-api.com/webhooks/buyersense",
  "events": ["lead.created"],
  "secret": "your-secret-key",
  "platform": "generic"
}
```

**Signature Header:**
BuyerSense sends the signature in the `X-BuyerSense-Signature` header:
```
X-BuyerSense-Signature: sha256=abc123def456...
```

**Verification (Node.js):**
```javascript
const crypto = require('crypto');

function verifyWebhook(payload, signature, secret) {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex');
  
  const received = signature.replace('sha256=', '');
  
  return crypto.timingSafeEqual(
    Buffer.from(expectedSignature),
    Buffer.from(received)
  );
}

// Express middleware
app.post('/webhooks/buyersense', (req, res) => {
  const signature = req.headers['x-buyersense-signature'];
  const secret = process.env.WEBHOOK_SECRET;
  
  if (!verifyWebhook(req.body, signature, secret)) {
    return res.status(401).json({ error: 'Invalid signature' });
  }
  
  // Process webhook
  console.log('Event:', req.body.event);
  res.json({ received: true });
});
```

#### Retry Logic

BuyerSense automatically retries failed webhooks with exponential backoff:
- **Attempt 1:** Immediate
- **Attempt 2:** 1 second delay
- **Attempt 3:** 2 second delay
- **Max Attempts:** 3

**No Retry On:**
- Client errors (4xx status codes)
- Signature verification failures
- Timeout exceeded (10 seconds)

---

### Integration Examples

#### Zapier
1. Create a "Catch Hook" webhook in Zapier
2. Copy the webhook URL
3. Add to BuyerSense with `platform: "generic"`
4. Use the payload data in your Zap

**Example Zap:**
- Trigger: Webhook (Catch Hook)
- Action 1: Add row to Google Sheets
- Action 2: Send email notification
- Action 3: Create Salesforce lead

#### Make (Integromat)
1. Create a "Custom Webhook" module
2. Copy the webhook URL
3. Add to BuyerSense
4. Map fields to your scenario

#### n8n
1. Add "Webhook" node
2. Set method to POST
3. Copy webhook URL
4. Add to BuyerSense
5. Connect to other nodes

#### Custom API
```javascript
// Express webhook receiver
app.post('/webhooks/buyersense', async (req, res) => {
  const { event, data } = req.body;
  
  if (event === 'lead.created') {
    // Add to CRM
    await crm.createLead({
      company: data.company,
      score: data.score,
      source: data.source,
      notes: data.socialSignal?.content
    });
    
    // Send notification
    await slack.sendMessage(`New ${data.classification} lead: ${data.company}`);
  }
  
  res.json({ received: true });
});
```

---

### Best Practices

1. **Use HTTPS:** Always use HTTPS URLs for webhooks (required)
2. **Verify Signatures:** Validate HMAC signatures for security
3. **Respond Quickly:** Return 200 OK within 10 seconds
4. **Handle Retries:** Implement idempotency (check event IDs)
5. **Log Events:** Keep audit trail of received webhooks
6. **Test First:** Use test webhook endpoint before going live
7. **Monitor Failures:** Check webhook logs regularly

---

### Rate Limits

- **Webhook Delivery:** 100 webhooks per minute per account
- **Configuration Changes:** 10 per minute
- **Test Webhooks:** 20 per hour

---

### Troubleshooting

**Webhook not received:**
1. Check webhook URL is correct (HTTPS required)
2. Verify endpoint returns 200 OK
3. Check firewall/security rules
4. Review webhook logs in BuyerSense
5. Send test webhook to verify connectivity

**Signature verification failing:**
1. Ensure secret matches configuration
2. Use raw request body (not parsed JSON)
3. Check header name: `X-BuyerSense-Signature`
4. Verify HMAC algorithm: SHA-256

**Slack/Discord webhooks not formatting:**
1. Ensure `platform` is set correctly
2. Verify webhook URL format (Slack/Discord specific)
3. Check channel permissions
4. Test with test webhook endpoint

---

### Support

For webhook integration support:
- Email: support@buyersense.ai
- Documentation: https://docs.buyersense.ai/webhooks
- Examples: https://github.com/buyersense/webhook-examples

