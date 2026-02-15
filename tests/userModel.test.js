const mongoose = require('mongoose');
const User = require('../server/models/User');

describe('User Model', () => {
  beforeAll(async () => {
    await mongoose.connect('mongodb://localhost:27017/buyersense_test', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  describe('User Creation', () => {
    test('should create a new user with default values', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User'
      };

      const user = new User(userData);
      await user.save();

      expect(user.email).toBe('test@example.com');
      expect(user.name).toBe('Test User');
      expect(user.subscription.plan).toBe('free');
      expect(user.subscription.status).toBe('active');
      expect(user.usage.leadsThisMonth).toBe(0);
      expect(user.usage.scrapingRequestsToday).toBe(0);
    });

    test('should hash password before saving', async () => {
      const user = new User({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User'
      });

      await user.save();
      expect(user.password).not.toBe('password123');
      expect(user.password.length).toBeGreaterThan(20);
    });
  });

  describe('Usage Limits', () => {
    test('should return false when under limit', async () => {
      const user = new User({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        subscription: { plan: 'starter' },
        usage: { leadsThisMonth: 100 }
      });

      await user.save();
      expect(user.hasReachedLimit('leads')).toBe(false);
    });

    test('should return true when at limit', async () => {
      const user = new User({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        subscription: { plan: 'free' },
        usage: { leadsThisMonth: 100 }
      });

      await user.save();
      expect(user.hasReachedLimit('leads')).toBe(true);
    });

    test('should increment usage correctly', async () => {
      const user = new User({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User'
      });

      await user.save();
      
      await user.incrementUsage('leads');
      expect(user.usage.leadsThisMonth).toBe(1);

      await user.incrementUsage('scraping');
      expect(user.usage.scrapingRequestsToday).toBe(1);
    });
  });

  describe('Plan Management', () => {
    test('should update limits when plan changes', async () => {
      const user = new User({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        subscription: { plan: 'free' }
      });

      await user.save();
      expect(user.usage.limits.leads).toBe(100);

      user.subscription.plan = 'professional';
      await user.updateLimitsForPlan();
      
      expect(user.usage.limits.leads).toBe(10000);
      expect(user.usage.limits.scrapingDaily).toBe(1000);
    });
  });

  describe('Usage Reset', () => {
    test('should reset monthly usage on new month', async () => {
      const lastMonth = new Date();
      lastMonth.setMonth(lastMonth.getMonth() - 1);

      const user = new User({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        usage: {
          leadsThisMonth: 50,
          lastMonthlyReset: lastMonth
        }
      });

      await user.save();
      await user.resetUsageIfNeeded();

      expect(user.usage.leadsThisMonth).toBe(0);
    });

    test('should reset daily usage on new day', async () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);

      const user = new User({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        usage: {
          scrapingRequestsToday: 50,
          lastDailyReset: yesterday
        }
      });

      await user.save();
      await user.resetUsageIfNeeded();

      expect(user.usage.scrapingRequestsToday).toBe(0);
    });
  });

  describe('Password Comparison', () => {
    test('should correctly compare passwords', async () => {
      const user = new User({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User'
      });

      await user.save();

      const isMatch = await user.comparePassword('password123');
      expect(isMatch).toBe(true);

      const isNotMatch = await user.comparePassword('wrongpassword');
      expect(isNotMatch).toBe(false);
    });
  });
});
