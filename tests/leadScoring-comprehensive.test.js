const LeadScoringEngine = require('../server/services/leadScoring');

describe('LeadScoringEngine - Comprehensive Tests', () => {
  let engine;

  beforeEach(() => {
    engine = new LeadScoringEngine();
  });

  describe('Constructor & Configuration', () => {
    test('should initialize with correct default weights', () => {
      expect(engine.weights.companySize).toBe(0.25);
      expect(engine.weights.industry).toBe(0.20);
      expect(engine.weights.techStack).toBe(0.15);
      expect(engine.weights.buyingSignals).toBe(0.25);
      expect(engine.weights.engagement).toBe(0.15);
    });

    test('weights should sum to 1.0', () => {
      const total = Object.values(engine.weights).reduce((a, b) => a + b, 0);
      expect(total).toBe(1.0);
    });
  });

  describe('scoreCompanySize', () => {
    const testCases = [
      { input: 'enterprise', expected: 1.0 },
      { input: 'large', expected: 0.8 },
      { input: 'medium', expected: 0.6 },
      { input: 'small', expected: 0.4 },
      { input: 'startup', expected: 0.3 },
    ];

    testCases.forEach(({ input, expected }) => {
      test(`should return ${expected} for ${input}`, () => {
        expect(engine.scoreCompanySize(input)).toBe(expected);
      });
    });

    test('should be case insensitive', () => {
      expect(engine.scoreCompanySize('ENTERPRISE')).toBe(1.0);
      expect(engine.scoreCompanySize('Enterprise')).toBe(1.0);
    });

    test('should default to 0.5 for unknown sizes', () => {
      expect(engine.scoreCompanySize('unknown')).toBe(0.5);
      expect(engine.scoreCompanySize(null)).toBe(0.5);
      expect(engine.scoreCompanySize(undefined)).toBe(0.5);
      expect(engine.scoreCompanySize('')).toBe(0.5);
    });
  });

  describe('scoreIndustry', () => {
    const highValueIndustries = ['technology', 'saas', 'finance', 'healthcare', 'e-commerce', 'manufacturing', 'consulting'];

    highValueIndustries.forEach(industry => {
      test(`should return 0.9 for ${industry}`, () => {
        expect(engine.scoreIndustry(industry)).toBe(0.9);
      });
    });

    test('should be case insensitive', () => {
      expect(engine.scoreIndustry('TECHNOLOGY')).toBe(0.9);
      expect(engine.scoreIndustry('Technology')).toBe(0.9);
    });

    test('should return 0.6 for low-value industries', () => {
      expect(engine.scoreIndustry('retail')).toBe(0.6);
      expect(engine.scoreIndustry('agriculture')).toBe(0.6);
    });

    test('should handle null/undefined/empty', () => {
      expect(engine.scoreIndustry(null)).toBe(0.6);
      expect(engine.scoreIndustry(undefined)).toBe(0.6);
      expect(engine.scoreIndustry('')).toBe(0.6);
    });
  });

  describe('scoreTechStack', () => {
    test('should return 1.0 when 5+ preferred techs match', () => {
      expect(engine.scoreTechStack(['React', 'Node.js', 'Python', 'AWS', 'Kubernetes'])).toBe(1.0);
    });

    test('should return 0.8 when 4 preferred techs match', () => {
      expect(engine.scoreTechStack(['React', 'Node.js', 'Python', 'AWS'])).toBe(0.8);
    });

    test('should return 0.6 when 3 preferred techs match', () => {
      expect(engine.scoreTechStack(['React', 'Node.js', 'Python'])).toBe(0.6);
    });

    test('should return 0.4 when 2 preferred techs match', () => {
      expect(engine.scoreTechStack(['React', 'Node.js'])).toBe(0.4);
    });

    test('should return 0.2 when 1 preferred tech matches', () => {
      expect(engine.scoreTechStack(['React'])).toBe(0.2);
    });

    test('should return 0 for empty array', () => {
      expect(engine.scoreTechStack([])).toBe(0);
    });

    test('should be case insensitive', () => {
      expect(engine.scoreTechStack(['REACT', 'NODE.JS'])).toBe(0.4);
    });

    test('should handle partial matches', () => {
      expect(engine.scoreTechStack(['ReactJS', 'AWS'])).toBe(0.4);
    });

    test('should return 0 for non-preferred technologies', () => {
      expect(engine.scoreTechStack(['jQuery', 'PHP'])).toBe(0);
    });

    test('should cap at maximum score of 1.0', () => {
      expect(engine.scoreTechStack(['React', 'Node.js', 'Python', 'AWS', 'Kubernetes', 'Salesforce'])).toBe(1.0);
    });
  });

  describe('scoreBuyingSignals', () => {
    describe('Individual signal scoring', () => {
      test('should score demo_request highly', () => {
        const score = engine.scoreBuyingSignals([{ type: 'demo_request', confidence: 1 }]);
        expect(score).toBeGreaterThanOrEqual(0.8);
      });

      test('should score trial_signup highly', () => {
        const score = engine.scoreBuyingSignals([{ type: 'trial_signup', confidence: 1 }]);
        expect(score).toBeGreaterThanOrEqual(0.7);
      });

      test('should score pricing_inquiry appropriately', () => {
        const score = engine.scoreBuyingSignals([{ type: 'pricing_inquiry', confidence: 1 }]);
        expect(score).toBeGreaterThanOrEqual(0.6);
      });
    });

    describe('Temporal decay', () => {
      test('should apply no decay for recent signals', () => {
        const signals = [{ type: 'demo_request', confidence: 1, detected: new Date().toISOString() }];
        const score = engine.scoreBuyingSignals(signals);
        expect(score).toBeGreaterThanOrEqual(0.85);
      });

      test('should apply decay for old signals', () => {
        const recent = [{ type: 'demo_request', confidence: 1, detected: new Date().toISOString() }];
        const old = [{ type: 'demo_request', confidence: 1, detected: new Date(Date.now() - 30*24*60*60*1000).toISOString() }];
        expect(engine.scoreBuyingSignals(recent)).toBeGreaterThan(engine.scoreBuyingSignals(old));
      });

      test('should handle signals without detected date', () => {
        const score = engine.scoreBuyingSignals([{ type: 'demo_request', confidence: 1 }]);
        expect(score).toBeGreaterThanOrEqual(0.8);
      });
    });

    describe('Confidence weighting', () => {
      test('should weight high confidence signals higher', () => {
        const high = engine.scoreBuyingSignals([{ type: 'demo_request', confidence: 1 }]);
        const low = engine.scoreBuyingSignals([{ type: 'demo_request', confidence: 0.1 }]);
        expect(high).toBeGreaterThan(low);
      });
    });

    test('should cap at maximum score of 1.0', () => {
      const signals = [
        { type: 'demo_request', confidence: 1 },
        { type: 'trial_signup', confidence: 1 },
        { type: 'pricing_inquiry', confidence: 1 }
      ];
      expect(engine.scoreBuyingSignals(signals)).toBeLessThanOrEqual(1.0);
    });

    test('should return 0 for empty array', () => {
      expect(engine.scoreBuyingSignals([])).toBe(0);
    });
  });

  describe('scoreEngagement', () => {
    test('should score 0 at 0', () => {
      expect(engine.scoreEngagement({})).toBe(0);
      expect(engine.scoreEngagement({ emailOpens: 0 })).toBe(0);
    });

    test('should cap email opens at 0.2', () => {
      expect(engine.scoreEngagement({ emailOpens: 10 })).toBe(0.2);
      expect(engine.scoreEngagement({ emailOpens: 100 })).toBe(0.2);
    });

    test('should cap link clicks at 0.3', () => {
      expect(engine.scoreEngagement({ linkClicks: 5 })).toBe(0.3);
      expect(engine.scoreEngagement({ linkClicks: 100 })).toBe(0.3);
    });

    test('should cap website visits at 0.3', () => {
      expect(engine.scoreEngagement({ websiteVisits: 20 })).toBe(0.3);
      expect(engine.scoreEngagement({ websiteVisits: 100 })).toBe(0.3);
    });

    test('should cap content downloads at 0.1', () => {
      expect(engine.scoreEngagement({ contentDownloads: 3 })).toBe(0.1);
      expect(engine.scoreEngagement({ contentDownloads: 100 })).toBe(0.1);
    });

    test('should cap social engagement at 0.1', () => {
      expect(engine.scoreEngagement({ socialEngagement: 10 })).toBe(0.1);
      expect(engine.scoreEngagement({ socialEngagement: 100 })).toBe(0.1);
    });

    test('should combine all engagement metrics', () => {
      const engagement = {
        emailOpens: 10,
        linkClicks: 5,
        websiteVisits: 20,
        contentDownloads: 3,
        socialEngagement: 10
      };
      expect(engine.scoreEngagement(engagement)).toBe(1.0);
    });
  });

  describe('classifyLead', () => {
    test('should classify score >= 80 as hot', () => {
      expect(engine.classifyLead(80)).toBe('hot');
      expect(engine.classifyLead(100)).toBe('hot');
    });

    test('should classify score >= 60 and < 80 as warm', () => {
      expect(engine.classifyLead(60)).toBe('warm');
      expect(engine.classifyLead(79)).toBe('warm');
    });

    test('should classify score >= 40 and < 60 as cold', () => {
      expect(engine.classifyLead(40)).toBe('cold');
      expect(engine.classifyLead(59)).toBe('cold');
    });

    test('should classify score < 40 as unqualified', () => {
      expect(engine.classifyLead(0)).toBe('unqualified');
      expect(engine.classifyLead(39)).toBe('unqualified');
    });
  });

  describe('calculatePriority', () => {
    test('should return high for score >= 80', () => {
      expect(engine.calculatePriority(80)).toBe('high');
    });

    test('should return medium for score >= 60 and < 80', () => {
      expect(engine.calculatePriority(60)).toBe('medium');
    });

    test('should return low for score < 60', () => {
      expect(engine.calculatePriority(59)).toBe('low');
    });
  });

  describe('calculateScore - Full Integration', () => {
    test('should return complete result with all required fields', () => {
      const result = engine.calculateScore({ companySize: 'medium', industry: 'tech' });
      expect(result).toHaveProperty('totalScore');
      expect(result).toHaveProperty('breakdown');
      expect(result).toHaveProperty('classification');
      expect(result).toHaveProperty('priority');
    });

    test('should calculate hot lead correctly', () => {
      const leadData = {
        companySize: 'enterprise',
        industry: 'technology',
        technologies: ['React', 'Node.js', 'Python', 'AWS', 'Kubernetes'],
        signals: [{ type: 'demo_request', confidence: 1, detected: new Date().toISOString() }],
        engagement: { emailOpens: 10, linkClicks: 5, websiteVisits: 20, contentDownloads: 3, socialEngagement: 10 }
      };
      const result = engine.calculateScore(leadData);
      expect(result.totalScore).toBeGreaterThanOrEqual(80);
      expect(result.classification).toBe('hot');
      expect(result.priority).toBe('high');
    });

    test('should calculate warm lead correctly', () => {
      const leadData = {
        companySize: 'large',
        industry: 'e-commerce',
        technologies: ['React', 'Node.js'],
        signals: [{ type: 'tech_adoption', confidence: 1 }],
        engagement: { emailOpens: 5 }
      };
      const result = engine.calculateScore(leadData);
      expect(result.totalScore).toBeGreaterThanOrEqual(50);
      expect(result.totalScore).toBeLessThan(80);
      expect(['warm', 'cold']).toContain(result.classification);
    });

    test('should calculate cold lead correctly', () => {
      const leadData = {
        companySize: 'medium',
        industry: 'retail',
        technologies: ['WordPress'],
        signals: [],
        engagement: { emailOpens: 2 }
      };
      const result = engine.calculateScore(leadData);
      expect(result.totalScore).toBeGreaterThanOrEqual(30);
      expect(result.totalScore).toBeLessThan(60);
      expect(['cold', 'unqualified']).toContain(result.classification);
    });

    test('should calculate unqualified lead correctly', () => {
      const leadData = {
        companySize: 'startup',
        industry: 'agriculture',
        technologies: [],
        signals: [],
        engagement: {}
      };
      const result = engine.calculateScore(leadData);
      expect(result.totalScore).toBeLessThan(40);
      expect(result.classification).toBe('unqualified');
    });

    test('should handle missing optional fields', () => {
      const result = engine.calculateScore({ companySize: 'medium', industry: 'technology' });
      expect(result.totalScore).toBeGreaterThan(0);
    });

    test('should round total score to integer', () => {
      const result = engine.calculateScore({ companySize: 'enterprise', industry: 'tech' });
      expect(Number.isInteger(result.totalScore)).toBe(true);
    });

    test('should provide breakdown for each factor', () => {
      const result = engine.calculateScore({ companySize: 'large', industry: 'saas' });
      expect(result.breakdown).toHaveProperty('companySize');
      expect(result.breakdown).toHaveProperty('industry');
      expect(result.breakdown).toHaveProperty('techStack');
      expect(result.breakdown).toHaveProperty('buyingSignals');
      expect(result.breakdown).toHaveProperty('engagement');
    });
  });

  describe('Edge Cases', () => {
    test('should handle empty lead data', () => {
      const result = engine.calculateScore({});
      expect(result.totalScore).toBeDefined();
    });

    test('score should always be between 0 and 100', () => {
      const testCases = [
        { companySize: 'enterprise', industry: 'technology' },
        { companySize: 'startup', industry: 'agriculture' },
        { companySize: 'large', industry: 'finance', signals: [{ type: 'demo_request', confidence: 1 }] }
      ];
      testCases.forEach(leadData => {
        const result = engine.calculateScore(leadData);
        expect(result.totalScore).toBeGreaterThanOrEqual(0);
        expect(result.totalScore).toBeLessThanOrEqual(100);
      });
    });

    test('breakdown scores should always be between 0 and 1', () => {
      const result = engine.calculateScore({
        companySize: 'enterprise',
        industry: 'technology',
        technologies: ['React', 'Node.js', 'Python', 'AWS', 'Kubernetes'],
        signals: [{ type: 'demo_request', confidence: 1 }],
        engagement: { emailOpens: 100, linkClicks: 100, websiteVisits: 100, contentDownloads: 100, socialEngagement: 100 }
      });
      Object.values(result.breakdown).forEach(score => {
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(1);
      });
    });
  });
});
