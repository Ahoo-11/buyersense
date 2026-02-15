const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const Lead = require('../server/models/Lead');
const User = require('../server/models/User');

describe('New Features - Export, Import, Analytics', () => {
  let authToken;
  let userId;
  
  beforeAll(async () => {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI_TEST || 'mongodb://localhost:27017/buyersense-test');
    }
    
    // Create test user and get auth token
    const testUser = {
      name: 'Test User',
      email: 'test@buyersense.com',
      password: 'TestPassword123!'
    };
    
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send(testUser);
    
    authToken = registerRes.body.token;
    userId = registerRes.body.user.id;
  });
  
  afterAll(async () => {
    // Clean up test data
    await User.deleteMany({ email: 'test@buyersense.com' });
    await Lead.deleteMany({ user: userId });
    await mongoose.connection.close();
  });
  
  describe('Analytics API', () => {
    beforeEach(async () => {
      // Create test leads
      await Lead.create([
        {
          user: userId,
          companyName: 'Test Corp 1',
          domain: 'testcorp1.com',
          industry: 'Software',
          companySize: '100-500',
          status: 'new',
          scoring: {
            totalScore: 85,
            classification: 'hot',
            priority: 'high'
          }
        },
        {
          user: userId,
          companyName: 'Test Corp 2',
          domain: 'testcorp2.com',
          industry: 'E-commerce',
          companySize: '50-100',
          status: 'contacted',
          scoring: {
            totalScore: 65,
            classification: 'warm',
            priority: 'medium'
          }
        },
        {
          user: userId,
          companyName: 'Test Corp 3',
          domain: 'testcorp3.com',
          industry: 'Software',
          companySize: '1-50',
          status: 'qualified',
          scoring: {
            totalScore: 35,
            classification: 'cold',
            priority: 'low'
          }
        }
      ]);
    });
    
    afterEach(async () => {
      await Lead.deleteMany({ user: userId });
    });
    
    test('GET /api/analytics/overview - should return comprehensive analytics', async () => {
      const res = await request(app)
        .get('/api/analytics/overview')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body).toHaveProperty('summary');
      expect(res.body.summary).toHaveProperty('totalLeads', 3);
      expect(res.body.summary).toHaveProperty('hotLeads', 1);
      expect(res.body.summary).toHaveProperty('warmLeads', 1);
      expect(res.body.summary).toHaveProperty('coldLeads', 1);
      expect(res.body).toHaveProperty('leadsByStatus');
      expect(res.body).toHaveProperty('topIndustries');
      expect(res.body).toHaveProperty('topTechnologies');
    });
    
    test('GET /api/analytics/scoring-distribution - should return score buckets', async () => {
      const res = await request(app)
        .get('/api/analytics/scoring-distribution')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body).toHaveProperty('distribution');
      expect(Array.isArray(res.body.distribution)).toBe(true);
      expect(res.body.distribution.length).toBe(5); // 5 score ranges
    });
    
    test('GET /api/analytics/performance - should return performance metrics', async () => {
      const res = await request(app)
        .get('/api/analytics/performance')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body).toHaveProperty('leadsThisMonth');
      expect(res.body).toHaveProperty('leadsLastMonth');
      expect(res.body).toHaveProperty('monthOverMonthGrowth');
      expect(res.body).toHaveProperty('conversionRate');
    });
    
    test('Analytics endpoints should require authentication', async () => {
      await request(app)
        .get('/api/analytics/overview')
        .expect(401);
    });
  });
  
  describe('Export API', () => {
    beforeEach(async () => {
      // Create test leads for export
      await Lead.create({
        user: userId,
        companyName: 'Export Test Corp',
        domain: 'exporttest.com',
        industry: 'Technology',
        contactEmail: 'contact@exporttest.com',
        scoring: {
          totalScore: 75,
          classification: 'hot'
        }
      });
    });
    
    afterEach(async () => {
      await Lead.deleteMany({ user: userId });
    });
    
    test('GET /api/export/leads/csv - should export leads as CSV', async () => {
      const res = await request(app)
        .get('/api/export/leads/csv')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.headers['content-type']).toMatch(/text\/csv/);
      expect(res.headers['content-disposition']).toMatch(/attachment/);
      expect(res.text).toContain('Company Name');
      expect(res.text).toContain('Export Test Corp');
    });
    
    test('GET /api/export/leads/json - should export leads as JSON', async () => {
      const res = await request(app)
        .get('/api/export/leads/json')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.body).toHaveProperty('exportDate');
      expect(res.body).toHaveProperty('totalLeads');
      expect(res.body).toHaveProperty('leads');
      expect(Array.isArray(res.body.leads)).toBe(true);
    });
    
    test('Export with filters - should filter by score', async () => {
      const res = await request(app)
        .get('/api/export/leads/csv?minScore=70')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.text).toContain('Export Test Corp');
    });
  });
  
  describe('Import API', () => {
    test('GET /api/import/template/csv - should return template', async () => {
      const res = await request(app)
        .get('/api/import/template/csv')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
      
      expect(res.headers['content-type']).toMatch(/text\/csv/);
      expect(res.text).toContain('Company Name,Domain');
    });
    
    // Note: File upload testing would require mock files
    // This is a placeholder for future implementation
  });
});
