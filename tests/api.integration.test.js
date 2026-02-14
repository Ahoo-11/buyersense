const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');

describe('API Integration Tests', () => {
  let authToken;
  let userId;

  beforeAll(async () => {
    // Connect to test database
    const testDbUri = process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/buyersense_test';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(testDbUri);
    }
  });

  afterAll(async () => {
    // Clean up test data and close connection
    await mongoose.connection.db.dropDatabase();
    await mongoose.connection.close();
  });

  describe('Authentication Flow', () => {
    test('POST /api/auth/register - should create new user', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test User',
          email: 'test@example.com',
          password: 'TestPassword123',
          company: 'Test Company'
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('token');
      expect(response.body.user).toHaveProperty('email', 'test@example.com');
      
      authToken = response.body.token;
      userId = response.body.user.id;
    });

    test('POST /api/auth/register - should reject duplicate email', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Duplicate User',
          email: 'test@example.com',
          password: 'Password123',
          company: 'Another Company'
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    test('POST /api/auth/login - should authenticate user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'TestPassword123'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('token');
    });

    test('POST /api/auth/login - should reject wrong password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'WrongPassword'
        });

      expect(response.status).toBe(401);
    });

    test('GET /api/auth/profile - should return user profile', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.email).toBe('test@example.com');
    });

    test('GET /api/auth/profile - should reject without token', async () => {
      const response = await request(app)
        .get('/api/auth/profile');

      expect(response.status).toBe(401);
    });
  });

  describe('Lead Management', () => {
    let leadId;

    test('POST /api/leads - should create new lead', async () => {
      const response = await request(app)
        .post('/api/leads')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          company: {
            name: 'Stripe',
            domain: 'stripe.com',
            industry: 'technology',
            companySize: 'enterprise'
          },
          technologies: ['React', 'Node.js', 'AWS', 'Kubernetes'],
          buyingSignals: [
            {
              type: 'demo_request',
              detectedAt: new Date()
            }
          ]
        });

      expect(response.status).toBe(201);
      expect(response.body.company.name).toBe('Stripe');
      expect(response.body.scoring).toHaveProperty('totalScore');
      expect(response.body.scoring.totalScore).toBeGreaterThan(0);
      
      leadId = response.body._id;
    });

    test('GET /api/leads - should return all leads', async () => {
      const response = await request(app)
        .get('/api/leads')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.leads).toBeInstanceOf(Array);
      expect(response.body.leads.length).toBeGreaterThan(0);
      expect(response.body).toHaveProperty('pagination');
    });

    test('GET /api/leads?classification=hot - should filter by classification', async () => {
      const response = await request(app)
        .get('/api/leads?classification=hot')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      response.body.leads.forEach(lead => {
        expect(lead.scoring.classification).toBe('hot');
      });
    });

    test('GET /api/leads/high-value - should return high-value leads', async () => {
      const response = await request(app)
        .get('/api/leads/high-value')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toBeInstanceOf(Array);
    });

    test('GET /api/leads/:id - should return specific lead', async () => {
      const response = await request(app)
        .get(`/api/leads/${leadId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body._id).toBe(leadId);
    });
  });

  describe('Web Scraping API', () => {
    test('GET /api/scraping/status - should return scraping service status', async () => {
      const response = await request(app)
        .get('/api/scraping/status')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('capabilities');
    });

    test('POST /api/scraping/company - should scrape company data', async () => {
      const response = await request(app)
        .post('/api/scraping/company')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          domain: 'example.com'
        })
        .timeout(30000); // Scraping can take time

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('domain', 'example.com');
      expect(response.body).toHaveProperty('technologies');
    }, 30000);

    test('POST /api/scraping/company - should reject invalid domain', async () => {
      const response = await request(app)
        .post('/api/scraping/company')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          domain: 'not-a-valid-domain'
        });

      expect(response.status).toBe(400);
    });

    test('POST /api/scraping/bulk - should reject too many domains', async () => {
      const domains = Array(15).fill(null).map((_, i) => `example${i}.com`);
      
      const response = await request(app)
        .post('/api/scraping/bulk')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ domains });

      expect(response.status).toBe(400);
    });
  });

  describe('Payment API', () => {
    test('GET /api/payments/plans - should return pricing plans', async () => {
      const response = await request(app)
        .get('/api/payments/plans');

      expect(response.status).toBe(200);
      expect(response.body).toBeInstanceOf(Array);
      expect(response.body.length).toBeGreaterThanOrEqual(3);
      
      const starterPlan = response.body.find(p => p.name === 'Starter');
      expect(starterPlan).toBeDefined();
      expect(starterPlan.price).toBe(29);
    });

    test('GET /api/payments/subscription - should return subscription status', async () => {
      const response = await request(app)
        .get('/api/payments/subscription')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status');
    });

    test('POST /api/payments/checkout - should create checkout session', async () => {
      const response = await request(app)
        .post('/api/payments/checkout')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          priceId: 'price_starter_plan'
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('sessionId');
      expect(response.body).toHaveProperty('url');
    });
  });

  describe('Health & Error Handling', () => {
    test('GET /api/health - should return health status', async () => {
      const response = await request(app)
        .get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('OK');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('database');
    });

    test('GET /api/nonexistent - should return 404', async () => {
      const response = await request(app)
        .get('/api/nonexistent');

      expect(response.status).toBe(404);
    });

    test('Rate limiting should work', async () => {
      // Make many rapid requests
      const requests = Array(120).fill(null).map(() =>
        request(app).get('/api/health')
      );

      const responses = await Promise.all(requests);
      const rateLimited = responses.some(r => r.status === 429);
      
      expect(rateLimited).toBe(true);
    }, 15000);
  });
});
