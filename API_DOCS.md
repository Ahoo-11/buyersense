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

### Payments (Stripe Integration)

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
Create Stripe checkout session (protected).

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
  "url": "https://checkout.stripe.com/pay/cs_test_a1b2c3d4..."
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
  "url": "https://billing.stripe.com/session/..."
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

### Stripe Webhook

**Endpoint:** `POST /api/payments/webhook`

Receives Stripe events for subscription updates, payment failures, etc.

**Headers:**
```
stripe-signature: <signature>
```

**Supported Events:**
- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_succeeded`
- `invoice.payment_failed`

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
