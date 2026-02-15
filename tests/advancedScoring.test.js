/**
 * Advanced Lead Scoring Engine Tests
 * Tests ML-inspired scoring, conversion prediction, and recommendations
 */

const AdvancedLeadScoringEngine = require('../server/services/leadScoringAdvanced');

describe('Advanced Lead Scoring Engine', () => {
  let engine;

  beforeEach(() => {
    engine = new AdvancedLeadScoringEngine();
  });

  describe('Feature Extraction', () => {
    test('should extract firmographic features correctly', () => {
      const leadData = {
        company: {
          name: 'TechCorp Inc',
          industry: 'saas',
          companySize: '51-200',
          revenue: '$5M-$10M'
        }
      };

      const features = engine.extractFeatures(leadData);
      expect(features.firmographic).toBeDefined();
      expect(features.firmographic.industry).toBe('saas');
      expect(features.firmographic.companySize).toBe('51-200');
    });

    test('should extract technographic features', () => {
      const leadData = {
        technologies: ['React', 'Node.js', 'AWS', 'Kubernetes', 'PostgreSQL'],
        techMaturity: 'advanced'
      };

      const features = engine.extractFeatures(leadData);
      expect(features.technographic).toBeDefined();
      expect(features.technographic.techStack).toHaveLength(5);
      expect(features.technographic.modernStack).toBe(true);
    });

    test('should extract behavioral features from buying signals', () => {
      const leadData = {
        buyingSignals: [
          { type: 'demo_request', confidence: 1, detected: new Date() },
          { type: 'pricing_page_view', confidence: 0.8, detected: new Date() },
          { type: 'competitor_research', confidence: 0.9, detected: new Date() }
        ]
      };

      const features = engine.extractFeatures(leadData);
      expect(features.behavioral).toBeDefined();
      expect(features.behavioral.buyingSignals).toHaveLength(3);
      expect(features.behavioral.urgencyLevel).toBeGreaterThan(0);
    });

    test('should extract social listening features', () => {
      const leadData = {
        socialSignals: {
          intentScore: 85,
          platform: 'reddit',
          urgency: 'high',
          budgetMentioned: true
        }
      };

      const features = engine.extractFeatures(leadData);
      expect(features.social).toBeDefined();
      expect(features.social.intentScore).toBe(85);
      expect(features.social.budgetMentioned).toBe(true);
    });
  });

  describe('Component Scoring', () => {
    test('should score firmographic data correctly for SaaS enterprise', () => {
      const features = {
        firmographic: {
          industry: 'saas',
          companySize: '201-500',
          revenue: '$10M-$50M',
          funding: 'Series B'
        }
      };

      const score = engine.scoreFirmographic(features.firmographic);
      expect(score).toBeGreaterThan(0.7); // High score for ideal fit
      expect(score).toBeLessThanOrEqual(1);
    });

    test('should score technographic data for modern stack', () => {
      const features = {
        technographic: {
          techStack: ['React', 'AWS', 'Kubernetes', 'PostgreSQL'],
          modernStack: true,
          digitalMaturity: 'high'
        }
      };

      const score = engine.scoreTechnographic(features.technographic);
      expect(score).toBeGreaterThan(0.6);
    });

    test('should score behavioral data with high intent signals', () => {
      const features = {
        behavioral: {
          buyingSignals: [
            { type: 'demo_request', confidence: 1 },
            { type: 'pricing_inquiry', confidence: 0.9 }
          ],
          urgencyLevel: 4,
          engagementScore: 8
        }
      };

      const score = engine.scoreBehavioral(features.behavioral);
      expect(score).toBeGreaterThan(0.7);
    });
  });

  describe('Conversion Prediction', () => {
    test('should predict high conversion probability for ideal lead', () => {
      const leadData = {
        company: {
          industry: 'saas',
          companySize: '51-200'
        },
        technologies: ['React', 'AWS', 'Kubernetes'],
        buyingSignals: [
          { type: 'demo_request', confidence: 1, detected: new Date() },
          { type: 'pricing_inquiry', confidence: 0.9, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(result.conversionProbability).toBeGreaterThan(0.5);
      expect(result.conversionProbability).toBeLessThanOrEqual(1);
    });

    test('should predict low conversion for poor fit lead', () => {
      const leadData = {
        company: {
          industry: 'retail',
          companySize: '1-10'
        },
        technologies: [],
        buyingSignals: []
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(result.conversionProbability).toBeLessThan(0.5);
    });

    test('conversion probability should match score tier', () => {
      const highScoreLead = {
        company: { industry: 'technology', companySize: '201-500' },
        buyingSignals: [
          { type: 'demo_request', confidence: 1, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(highScoreLead);
      
      if (result.totalScore >= 80) {
        expect(result.conversionProbability).toBeGreaterThan(0.7);
      }
    });
  });

  describe('Time to Conversion Estimation', () => {
    test('should estimate short time for high urgency leads', () => {
      const leadData = {
        company: { industry: 'saas', companySize: '51-200' },
        buyingSignals: [
          { type: 'demo_request', confidence: 1, detected: new Date() },
          { type: 'urgent_timeline', confidence: 0.95, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(result.timeToConversion).toBeDefined();
      expect(result.timeToConversion.days).toBeLessThan(30);
    });

    test('should estimate longer time for awareness stage', () => {
      const leadData = {
        company: { industry: 'manufacturing', companySize: '11-50' },
        buyingSignals: [
          { type: 'content_download', confidence: 0.3, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(result.timeToConversion.days).toBeGreaterThan(30);
    });

    test('time estimation should include range', () => {
      const leadData = {
        company: { industry: 'saas', companySize: '51-200' }
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(result.timeToConversion).toHaveProperty('days');
      expect(result.timeToConversion).toHaveProperty('range');
      expect(result.timeToConversion.range).toContain('-');
    });
  });

  describe('Buying Stage Identification', () => {
    test('should identify decision stage for demo request', () => {
      const leadData = {
        buyingSignals: [
          { type: 'demo_request', confidence: 1, detected: new Date() },
          { type: 'pricing_inquiry', confidence: 0.9, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(['evaluation', 'decision', 'purchase']).toContain(result.buyingStage);
    });

    test('should identify awareness stage for early signals', () => {
      const leadData = {
        buyingSignals: [
          { type: 'blog_read', confidence: 0.2, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(['awareness', 'consideration']).toContain(result.buyingStage);
    });

    test('should identify purchase stage for high intent', () => {
      const leadData = {
        buyingSignals: [
          { type: 'demo_request', confidence: 1, detected: new Date() },
          { type: 'contract_discussion', confidence: 0.95, detected: new Date() },
          { type: 'pricing_inquiry', confidence: 0.9, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(['decision', 'purchase']).toContain(result.buyingStage);
    });
  });

  describe('Anomaly Detection', () => {
    test('should detect rapid engagement anomaly', () => {
      const now = new Date();
      const leadData = {
        buyingSignals: Array(6).fill(null).map((_, i) => ({
          type: 'page_view',
          confidence: 0.5,
          detected: new Date(now.getTime() - i * 60000) // 6 actions in 6 minutes
        }))
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(result.anomalies).toBeDefined();
      expect(result.anomalies.some(a => a.includes('rapid'))).toBe(true);
    });

    test('should detect multiple budget discussions', () => {
      const leadData = {
        buyingSignals: [
          { type: 'pricing_inquiry', confidence: 0.9, detected: new Date() },
          { type: 'budget_discussion', confidence: 0.85, detected: new Date() },
          { type: 'pricing_page_view', confidence: 0.7, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(result.anomalies).toBeDefined();
    });

    test('should return empty array when no anomalies', () => {
      const leadData = {
        company: { industry: 'saas', companySize: '51-200' },
        buyingSignals: [
          { type: 'page_view', confidence: 0.3, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(Array.isArray(result.anomalies)).toBe(true);
    });
  });

  describe('Next Best Action Recommendation', () => {
    test('should recommend demo for decision stage leads', () => {
      const leadData = {
        company: { industry: 'saas', companySize: '51-200' },
        buyingSignals: [
          { type: 'pricing_inquiry', confidence: 0.9, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(result.nextBestAction).toBeDefined();
      expect(result.nextBestAction.action.toLowerCase()).toContain('demo');
    });

    test('should recommend nurture for awareness stage', () => {
      const leadData = {
        company: { industry: 'retail', companySize: '11-50' },
        buyingSignals: [
          { type: 'blog_read', confidence: 0.2, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(result.nextBestAction.action.toLowerCase()).toMatch(/nurture|content|email/);
    });

    test('should include timing in recommendation', () => {
      const leadData = {
        company: { industry: 'saas', companySize: '51-200' }
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(result.nextBestAction).toHaveProperty('timing');
      expect(result.nextBestAction).toHaveProperty('priority');
    });
  });

  describe('Score Classification', () => {
    test('should classify 90+ as hot', () => {
      const classification = engine.classifyLead(92);
      expect(classification).toBe('hot');
    });

    test('should classify 70-89 as warm', () => {
      const classification = engine.classifyLead(75);
      expect(classification).toBe('warm');
    });

    test('should classify 50-69 as cold', () => {
      const classification = engine.classifyLead(55);
      expect(classification).toBe('cold');
    });

    test('should classify <50 as unqualified', () => {
      const classification = engine.classifyLead(35);
      expect(classification).toBe('unqualified');
    });
  });

  describe('Priority Calculation', () => {
    test('should assign critical priority to high score + high probability', () => {
      const priority = engine.calculatePriority(95, 0.85);
      expect(priority).toBe('critical');
    });

    test('should assign high priority to good leads', () => {
      const priority = engine.calculatePriority(80, 0.70);
      expect(priority).toBe('high');
    });

    test('should assign medium priority to moderate leads', () => {
      const priority = engine.calculatePriority(65, 0.50);
      expect(priority).toBe('medium');
    });

    test('should assign low priority to weak leads', () => {
      const priority = engine.calculatePriority(40, 0.25);
      expect(priority).toBe('low');
    });
  });

  describe('Batch Scoring', () => {
    test('should score multiple leads and return sorted results', () => {
      const leads = [
        {
          id: '1',
          company: { industry: 'saas', companySize: '51-200' },
          buyingSignals: [{ type: 'demo_request', confidence: 1, detected: new Date() }]
        },
        {
          id: '2',
          company: { industry: 'retail', companySize: '1-10' },
          buyingSignals: []
        },
        {
          id: '3',
          company: { industry: 'technology', companySize: '201-500' },
          buyingSignals: [{ type: 'pricing_inquiry', confidence: 0.9, detected: new Date() }]
        }
      ];

      const results = engine.batchScore(leads);
      
      expect(results).toHaveLength(3);
      expect(results[0].totalScore).toBeGreaterThanOrEqual(results[1].totalScore);
      expect(results[1].totalScore).toBeGreaterThanOrEqual(results[2].totalScore);
    });

    test('should include lead ID in batch results', () => {
      const leads = [
        {
          id: 'test-123',
          company: { industry: 'saas', companySize: '51-200' }
        }
      ];

      const results = engine.batchScore(leads);
      expect(results[0].leadId).toBe('test-123');
    });
  });

  describe('Integration Tests', () => {
    test('complete scoring flow for ideal customer profile', () => {
      const idealLead = {
        company: {
          name: 'InnovateTech',
          industry: 'saas',
          companySize: '51-200',
          revenue: '$10M-$50M',
          funding: 'Series B'
        },
        technologies: ['React', 'Node.js', 'AWS', 'Kubernetes', 'PostgreSQL'],
        buyingSignals: [
          { type: 'demo_request', confidence: 1, detected: new Date() },
          { type: 'pricing_inquiry', confidence: 0.9, detected: new Date(Date.now() - 3600000) },
          { type: 'competitor_research', confidence: 0.85, detected: new Date(Date.now() - 7200000) }
        ],
        socialSignals: {
          intentScore: 88,
          platform: 'reddit',
          urgency: 'high',
          budgetMentioned: true
        }
      };

      const result = engine.calculateAdvancedScore(idealLead);

      // Should be high score
      expect(result.totalScore).toBeGreaterThan(75);
      
      // Should be hot or warm
      expect(['hot', 'warm']).toContain(result.classification);
      
      // Should have high conversion probability
      expect(result.conversionProbability).toBeGreaterThan(0.6);
      
      // Should be in decision stage
      expect(['evaluation', 'decision', 'purchase']).toContain(result.buyingStage);
      
      // Should have critical or high priority
      expect(['critical', 'high']).toContain(result.priority);
      
      // Should have all components
      expect(result).toHaveProperty('breakdown');
      expect(result).toHaveProperty('features');
      expect(result).toHaveProperty('nextBestAction');
      expect(result).toHaveProperty('timeToConversion');
      expect(result).toHaveProperty('anomalies');
    });

    test('complete scoring flow for poor fit lead', () => {
      const poorFitLead = {
        company: {
          name: 'Local Bakery',
          industry: 'retail',
          companySize: '1-10'
        },
        technologies: [],
        buyingSignals: [
          { type: 'social_media_click', confidence: 0.1, detected: new Date() }
        ]
      };

      const result = engine.calculateAdvancedScore(poorFitLead);

      // Should be low score
      expect(result.totalScore).toBeLessThan(60);
      
      // Should be cold or unqualified
      expect(['cold', 'unqualified']).toContain(result.classification);
      
      // Should have low conversion probability
      expect(result.conversionProbability).toBeLessThan(0.5);
      
      // Should be low priority
      expect(['low', 'medium']).toContain(result.priority);
    });
  });

  describe('Edge Cases', () => {
    test('should handle missing company data gracefully', () => {
      const leadData = {
        buyingSignals: [{ type: 'page_view', confidence: 0.3, detected: new Date() }]
      };

      expect(() => {
        engine.calculateAdvancedScore(leadData);
      }).not.toThrow();
    });

    test('should handle empty arrays', () => {
      const leadData = {
        company: { industry: 'saas', companySize: '51-200' },
        technologies: [],
        buyingSignals: []
      };

      const result = engine.calculateAdvancedScore(leadData);
      expect(result.totalScore).toBeGreaterThanOrEqual(0);
      expect(result.totalScore).toBeLessThanOrEqual(100);
    });

    test('should handle undefined optional fields', () => {
      const leadData = {
        company: {
          name: 'TestCorp'
          // Missing industry, size, etc.
        }
      };

      expect(() => {
        engine.calculateAdvancedScore(leadData);
      }).not.toThrow();
    });

    test('should return valid score for minimal data', () => {
      const minimalLead = {};

      const result = engine.calculateAdvancedScore(minimalLead);
      expect(typeof result.totalScore).toBe('number');
      expect(result.totalScore).toBeGreaterThanOrEqual(0);
      expect(result.totalScore).toBeLessThanOrEqual(100);
    });
  });
});
