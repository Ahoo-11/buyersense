const AdvancedLeadScoringEngine = require('../server/services/leadScoringAdvanced');

describe('Advanced Lead Scoring Engine', () => {
  let engine;

  beforeEach(() => {
    engine = new AdvancedLeadScoringEngine();
  });

  describe('Feature Extraction', () => {
    test('should extract all feature dimensions', () => {
      const leadData = {
        companySize: '51-200',
        industry: 'saas',
        technologies: ['react', 'node.js', 'aws'],
        signals: [{ type: 'pricing_inquiry', detected: new Date(), confidence: 1.0 }],
        engagement: { emailOpens: 5, websiteVisits: 10 },
        socialIntentScore: 85
      };

      const features = engine.extractFeatures(leadData);

      expect(features).toHaveProperty('firmographic');
      expect(features).toHaveProperty('technographic');
      expect(features).toHaveProperty('behavioral');
      expect(features).toHaveProperty('contextual');
      expect(features).toHaveProperty('social');
    });

    test('should infer business model from data', () => {
      const saasLead = {
        industry: 'saas',
        technologies: ['api', 'cloud']
      };
      
      const features = engine.extractFeatures(saasLead);
      expect(features.firmographic.businessModel).toBe('saas');
    });

    test('should assess digital maturity', () => {
      const modernStack = ['react', 'kubernetes', 'aws', 'docker', 'node.js'];
      const maturity = engine.assessDigitalMaturity(modernStack);
      
      expect(maturity).toBeGreaterThan(0.8);
    });
  });

  describe('Advanced Scoring', () => {
    test('should calculate comprehensive score for hot lead', () => {
      const hotLead = {
        companySize: '201-500',
        industry: 'saas',
        technologies: ['react', 'kubernetes', 'aws', 'stripe'],
        signals: [
          { type: 'pricing_inquiry', detected: new Date(), confidence: 1.0 },
          { type: 'demo_request', detected: new Date(), confidence: 1.0 },
          { type: 'competitor_research', detected: new Date(), confidence: 0.9 }
        ],
        engagement: { 
          emailOpens: 8, 
          linkClicks: 5, 
          websiteVisits: 15,
          contentDownloads: 2 
        },
        socialIntentScore: 92,
        socialPlatforms: ['reddit', 'twitter']
      };

      const result = engine.calculateAdvancedScore(hotLead);

      expect(result.totalScore).toBeGreaterThan(75);
      expect(result.classification).toBe('hot');
      expect(result.priority).toMatch(/critical|high/);
      expect(result.conversionProbability).toBeGreaterThan(60);
    });

    test('should calculate score for cold lead', () => {
      const coldLead = {
        companySize: '1-10',
        industry: 'retail',
        technologies: [],
        signals: [],
        engagement: {},
        socialIntentScore: 20
      };

      const result = engine.calculateAdvancedScore(coldLead);

      expect(result.totalScore).toBeLessThan(50);
      expect(result.classification).toMatch(/cold|unqualified/);
      expect(result.conversionProbability).toBeLessThan(40);
    });
  });

  describe('Conversion Prediction', () => {
    test('should predict high conversion probability for qualified lead', () => {
      const qualifiedLead = {
        companySize: '51-200',
        industry: 'technology',
        technologies: ['react', 'aws'],
        signals: [
          { type: 'demo_request', detected: new Date(), confidence: 1.0 },
          { type: 'pricing_inquiry', detected: new Date(), confidence: 1.0 }
        ],
        engagement: { emailOpens: 10, websiteVisits: 20 },
        socialIntentScore: 85
      };

      const result = engine.calculateAdvancedScore(qualifiedLead);

      expect(result.conversionProbability).toBeGreaterThan(50);
      expect(result.conversionProbability).toBeLessThan(100);
    });

    test('should estimate faster conversion for urgent leads', () => {
      const urgentLead = {
        companySize: '51-200',
        industry: 'saas',
        technologies: ['react'],
        signals: [
          { type: 'demo_request', detected: new Date(), confidence: 1.0 },
          { type: 'pricing_inquiry', detected: new Date(), confidence: 1.0 },
          { type: 'trial_signup', detected: new Date(), confidence: 1.0 }
        ],
        engagement: { emailOpens: 15, websiteVisits: 30 },
        socialIntentScore: 90
      };

      const result = engine.calculateAdvancedScore(urgentLead);

      expect(result.timeToConversion.estimate).toBeLessThan(30);
      expect(result.timeToConversion.confidence).toMatch(/high|medium/);
    });
  });

  describe('Buying Stage Identification', () => {
    test('should identify decision stage from pricing signals', () => {
      const decisionLead = {
        companySize: '51-200',
        industry: 'saas',
        signals: [
          { type: 'pricing_inquiry', detected: new Date() },
          { type: 'demo_request', detected: new Date() }
        ]
      };

      const features = engine.extractFeatures(decisionLead);
      const stage = engine.identifyBuyingStage(features);

      expect(stage).toBe('decision');
    });

    test('should identify evaluation stage from feature requests', () => {
      const evaluationLead = {
        companySize: '51-200',
        industry: 'saas',
        signals: [
          { type: 'integration_inquiry', detected: new Date() },
          { type: 'competitor_research', detected: new Date() }
        ]
      };

      const features = engine.extractFeatures(evaluationLead);
      const stage = engine.identifyBuyingStage(features);

      expect(stage).toBe('evaluation');
    });

    test('should default to awareness stage with no signals', () => {
      const awareLeadData = {
        companySize: '11-50',
        industry: 'technology',
        signals: []
      };

      const features = engine.extractFeatures(awareLeadData);
      const stage = engine.identifyBuyingStage(features);

      expect(stage).toBe('awareness');
    });
  });

  describe('Anomaly Detection', () => {
    test('should detect rapid engagement anomaly', () => {
      const rapidLead = {
        companySize: '51-200',
        industry: 'saas',
        signals: [
          { type: 'pricing_inquiry', detected: new Date(Date.now() - 1000 * 60 * 60) },
          { type: 'demo_request', detected: new Date(Date.now() - 1000 * 60 * 30) },
          { type: 'feature_request', detected: new Date(Date.now() - 1000 * 60 * 15) },
          { type: 'integration_inquiry', detected: new Date(Date.now() - 1000 * 60 * 10) },
          { type: 'competitor_research', detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(rapidLead);

      expect(result.anomalies.length).toBeGreaterThan(0);
      expect(result.anomalies.some(a => a.type === 'rapid_engagement')).toBe(true);
    });

    test('should detect high social intent anomaly', () => {
      const highIntentLead = {
        companySize: '51-200',
        industry: 'saas',
        socialIntentScore: 95,
        signals: []
      };

      const result = engine.calculateAdvancedScore(highIntentLead);

      expect(result.anomalies.some(a => a.type === 'extreme_social_intent')).toBe(true);
      expect(result.anomalies.some(a => a.severity === 'critical')).toBe(true);
    });

    test('should detect budget signal anomaly', () => {
      const budgetLead = {
        companySize: '51-200',
        industry: 'saas',
        signals: [
          { type: 'pricing_inquiry', detected: new Date() },
          { type: 'demo_request', detected: new Date() },
          { type: 'pricing_inquiry', detected: new Date(Date.now() - 1000 * 60 * 60 * 2) }
        ]
      };

      const result = engine.calculateAdvancedScore(budgetLead);

      expect(result.anomalies.some(a => a.type === 'strong_budget_intent')).toBe(true);
    });
  });

  describe('Recommendations', () => {
    test('should recommend immediate call for hot decision-stage lead', () => {
      const hotLead = {
        companySize: '201-500',
        industry: 'saas',
        technologies: ['react', 'aws'],
        signals: [
          { type: 'pricing_inquiry', detected: new Date() },
          { type: 'demo_request', detected: new Date() }
        ],
        engagement: { emailOpens: 10, websiteVisits: 25 },
        socialIntentScore: 88
      };

      const result = engine.calculateAdvancedScore(hotLead);

      expect(result.recommendations.nextBestAction.action).toBe('immediate_call');
      expect(result.recommendations.nextBestAction.priority).toMatch(/critical|high/);
    });

    test('should recommend demo scheduling when demo requested', () => {
      const demoLead = {
        companySize: '51-200',
        industry: 'saas',
        signals: [
          { type: 'demo_request', detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(demoLead);

      expect(result.recommendations.nextBestAction.action).toBe('schedule_demo');
    });

    test('should recommend pricing for pricing inquiries', () => {
      const pricingLead = {
        companySize: '51-200',
        industry: 'saas',
        signals: [
          { type: 'pricing_inquiry', detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(pricingLead);

      expect(result.recommendations.nextBestAction.action).toBe('send_pricing');
    });
  });

  describe('Deal Size Estimation', () => {
    test('should estimate larger deals for enterprise companies', () => {
      const enterpriseLead = {
        companySize: '1000+',
        industry: 'finance'
      };

      const features = engine.extractFeatures(enterpriseLead);
      const dealSize = engine.estimateDealSize(features);

      expect(dealSize.estimate).toBeGreaterThan(50000);
    });

    test('should estimate smaller deals for startups', () => {
      const startupLead = {
        companySize: '1-10',
        industry: 'retail'
      };

      const features = engine.extractFeatures(startupLead);
      const dealSize = engine.estimateDealSize(features);

      expect(dealSize.estimate).toBeLessThan(10000);
    });

    test('should provide min-max range', () => {
      const lead = {
        companySize: '51-200',
        industry: 'saas'
      };

      const features = engine.extractFeatures(lead);
      const dealSize = engine.estimateDealSize(features);

      expect(dealSize).toHaveProperty('range');
      expect(dealSize.range).toHaveProperty('min');
      expect(dealSize.range).toHaveProperty('max');
      expect(dealSize.range.min).toBeLessThan(dealSize.estimate);
      expect(dealSize.range.max).toBeGreaterThan(dealSize.estimate);
    });
  });

  describe('Urgency Calculation', () => {
    test('should calculate critical urgency for anomalous leads', () => {
      const urgentLead = {
        companySize: '201-500',
        industry: 'saas',
        socialIntentScore: 95,
        signals: [
          { type: 'demo_request', detected: new Date() },
          { type: 'pricing_inquiry', detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(urgentLead);

      expect(result.recommendations.urgency).toMatch(/critical|high/);
    });

    test('should calculate low urgency for cold leads', () => {
      const coldLead = {
        companySize: '1-10',
        industry: 'retail',
        socialIntentScore: 20,
        signals: []
      };

      const result = engine.calculateAdvancedScore(coldLead);

      expect(result.recommendations.urgency).toMatch(/low|medium/);
    });
  });

  describe('Confidence Scoring', () => {
    test('should have high confidence with rich data', () => {
      const richDataLead = {
        companySize: '51-200',
        industry: 'saas',
        revenue: 5000000,
        technologies: ['react', 'node.js', 'aws', 'kubernetes', 'docker'],
        signals: [
          { type: 'pricing_inquiry', detected: new Date() },
          { type: 'demo_request', detected: new Date() },
          { type: 'feature_request', detected: new Date() }
        ],
        engagement: { emailOpens: 10, websiteVisits: 20 },
        socialIntentScore: 85,
        socialPlatforms: ['reddit', 'twitter']
      };

      const result = engine.calculateAdvancedScore(richDataLead);

      expect(result.confidence).toMatch(/high|very_high/);
    });

    test('should have low confidence with sparse data', () => {
      const sparseDataLead = {
        companySize: 'unknown',
        industry: 'unknown'
      };

      const result = engine.calculateAdvancedScore(sparseDataLead);

      expect(result.confidence).toMatch(/low|medium/);
    });
  });

  describe('Temporal Decay', () => {
    test('should apply decay to old signals', () => {
      const oldSignal = {
        type: 'pricing_inquiry',
        detected: new Date(Date.now() - 1000 * 60 * 60 * 24 * 60), // 60 days ago
        confidence: 1.0
      };

      const recentSignal = {
        type: 'pricing_inquiry',
        detected: new Date(),
        confidence: 1.0
      };

      const oldScore = engine.scoreBuyingSignalsAdvanced([oldSignal]);
      const recentScore = engine.scoreBuyingSignalsAdvanced([recentSignal]);

      expect(recentScore).toBeGreaterThan(oldScore);
    });
  });

  describe('Classification', () => {
    test('should classify score >= 80 as hot', () => {
      expect(engine.classifyLead(85)).toBe('hot');
    });

    test('should classify 60-79 as warm', () => {
      expect(engine.classifyLead(65)).toBe('warm');
    });

    test('should classify 40-59 as cold', () => {
      expect(engine.classifyLead(45)).toBe('cold');
    });

    test('should classify < 40 as unqualified', () => {
      expect(engine.classifyLead(30)).toBe('unqualified');
    });
  });

  describe('Priority Calculation', () => {
    test('should assign critical priority to high score + high conversion probability', () => {
      const priority = engine.calculatePriority(85, 85);
      expect(priority).toBe('critical');
    });

    test('should assign low priority to low score + low conversion probability', () => {
      const priority = engine.calculatePriority(35, 30);
      expect(priority).toBe('low');
    });
  });

  describe('Edge Cases', () => {
    test('should handle missing data gracefully', () => {
      const minimalLead = {};
      const result = engine.calculateAdvancedScore(minimalLead);

      expect(result).toHaveProperty('totalScore');
      expect(result).toHaveProperty('conversionProbability');
      expect(result.totalScore).toBeGreaterThanOrEqual(0);
      expect(result.totalScore).toBeLessThanOrEqual(100);
    });

    test('should handle null/undefined values', () => {
      const nullLead = {
        companySize: null,
        industry: undefined,
        technologies: null,
        signals: undefined
      };

      const result = engine.calculateAdvancedScore(nullLead);

      expect(result).toBeDefined();
      expect(result.totalScore).toBeGreaterThanOrEqual(0);
    });

    test('should cap scores at 100', () => {
      // Even with perfect data, score shouldn't exceed 100
      const perfectLead = {
        companySize: '1000+',
        industry: 'saas',
        revenue: 100000000,
        technologies: ['react', 'kubernetes', 'aws', 'docker', 'node.js', 'python'],
        signals: [
          { type: 'demo_request', detected: new Date(), confidence: 1.0 },
          { type: 'pricing_inquiry', detected: new Date(), confidence: 1.0 },
          { type: 'trial_signup', detected: new Date(), confidence: 1.0 }
        ],
        engagement: { 
          emailOpens: 50, 
          linkClicks: 30, 
          websiteVisits: 100,
          contentDownloads: 10,
          socialEngagement: 20
        },
        socialIntentScore: 100,
        socialPlatforms: ['reddit', 'twitter', 'discord']
      };

      const result = engine.calculateAdvancedScore(perfectLead);

      expect(result.totalScore).toBeLessThanOrEqual(100);
      expect(result.conversionProbability).toBeLessThanOrEqual(100);
    });
  });
});
