const LeadScoringEngine = require('../server/services/leadScoring');

describe('LeadScoringEngine', () => {
  let engine;

  beforeEach(() => {
    engine = new LeadScoringEngine();
  });

  describe('scoreCompanySize', () => {
    test('should score enterprise companies highest', () => {
      const score = engine.scoreCompanySize('enterprise');
      expect(score).toBe(1.0);
    });

    test('should score large companies 0.8', () => {
      const score = engine.scoreCompanySize('large');
      expect(score).toBe(0.8);
    });

    test('should score medium companies 0.6', () => {
      const score = engine.scoreCompanySize('medium');
      expect(score).toBe(0.6);
    });

    test('should score small companies 0.4', () => {
      const score = engine.scoreCompanySize('small');
      expect(score).toBe(0.4);
    });

    test('should score startups 0.3', () => {
      const score = engine.scoreCompanySize('startup');
      expect(score).toBe(0.3);
    });

    test('should default to 0.5 for unknown sizes', () => {
      const score = engine.scoreCompanySize('unknown');
      expect(score).toBe(0.5);
    });
  });

  describe('scoreIndustry', () => {
    test('should score high-value industries at 0.9', () => {
      expect(engine.scoreIndustry('technology')).toBe(0.9);
      expect(engine.scoreIndustry('saas')).toBe(0.9);
      expect(engine.scoreIndustry('finance')).toBe(0.9);
      expect(engine.scoreIndustry('healthcare')).toBe(0.9);
    });

    test('should default to 0.6 for other industries', () => {
      const score = engine.scoreIndustry('agriculture');
      expect(score).toBe(0.6);
    });
  });

  describe('scoreTechStack', () => {
    test('should score modern tech stack highly', () => {
      const technologies = ['React', 'Node.js', 'AWS', 'Docker', 'Kubernetes'];
      const score = engine.scoreTechStack(technologies);
      expect(score).toBeGreaterThanOrEqual(0.8);
    });

    test('should score legacy tech stack lower', () => {
      const technologies = ['jQuery', 'PHP', 'MySQL'];
      const score = engine.scoreTechStack(technologies);
      expect(score).toBeLessThan(0.5);
    });

    test('should return 0 for empty tech stack', () => {
      const score = engine.scoreTechStack([]);
      expect(score).toBe(0);
    });

    test('should handle mixed modern and legacy technologies', () => {
      const technologies = ['React', 'jQuery', 'AWS'];
      const score = engine.scoreTechStack(technologies);
      expect(score).toBeGreaterThanOrEqual(0.4);
      expect(score).toBeLessThan(0.8);
    });
  });

  describe('scoreBuyingSignals', () => {
    test('should score demo request highly', () => {
      const signals = [{ type: 'demo_request', confidence: 1 }];
      const score = engine.scoreBuyingSignals(signals);
      expect(score).toBeGreaterThanOrEqual(0.8);
    });

    test('should score trial signup highly', () => {
      const signals = [{ type: 'trial_signup', confidence: 1 }];
      const score = engine.scoreBuyingSignals(signals);
      expect(score).toBeGreaterThanOrEqual(0.7);
    });

    test('should apply temporal decay to old signals', () => {
      const recentSignal = [{ 
        type: 'demo_request', 
        confidence: 1,
        detected: new Date().toISOString()
      }];
      const oldSignal = [{ 
        type: 'demo_request', 
        confidence: 1,
        detected: new Date(Date.now() - 30*24*60*60*1000).toISOString()
      }];
      
      const recentScore = engine.scoreBuyingSignals(recentSignal);
      const oldScore = engine.scoreBuyingSignals(oldSignal);
      
      expect(recentScore).toBeGreaterThan(oldScore);
    });

    test('should handle multiple signals', () => {
      const signals = [
        { type: 'demo_request', confidence: 1 },
        { type: 'pricing_inquiry', confidence: 1 },
        { type: 'tech_adoption', confidence: 0.8 }
      ];
      const score = engine.scoreBuyingSignals(signals);
      expect(score).toBeGreaterThan(0);
    });

    test('should return 0 for no signals', () => {
      const score = engine.scoreBuyingSignals([]);
      expect(score).toBe(0);
    });
  });

  describe('scoreEngagement', () => {
    test('should score high engagement metrics', () => {
      const engagement = {
        emailOpens: 10,
        emailClicks: 5,
        websiteVisits: 8,
        contentDownloads: 3
      };
      const score = engine.scoreEngagement(engagement);
      expect(score).toBeGreaterThan(0.5);
    });

    test('should score low engagement lower', () => {
      const engagement = {
        emailOpens: 1,
        emailClicks: 0,
        websiteVisits: 1,
        contentDownloads: 0
      };
      const score = engine.scoreEngagement(engagement);
      expect(score).toBeLessThan(0.3);
    });

    test('should handle missing engagement data', () => {
      const score = engine.scoreEngagement({});
      expect(score).toBe(0);
    });
  });

  describe('calculateScore (integration)', () => {
    test('should classify hot lead correctly', () => {
      const leadData = {
        companySize: 'enterprise',
        industry: 'technology',
        technologies: ['React', 'AWS', 'Kubernetes', 'GraphQL', 'Node.js'],
        signals: [
          { type: 'demo_request', confidence: 1, detected: new Date().toISOString() },
          { type: 'pricing_inquiry', confidence: 1, detected: new Date().toISOString() }
        ],
        engagement: {
          emailOpens: 15,
          emailClicks: 8,
          websiteVisits: 20,
          contentDownloads: 5
        }
      };

      const result = engine.calculateScore(leadData);
      expect(result.totalScore).toBeGreaterThan(70);
      expect(result.classification).toBe('hot');
    });

    test('should classify warm lead correctly', () => {
      const leadData = {
        companySize: 'medium',
        industry: 'e-commerce',
        technologies: ['React', 'Node.js'],
        signals: [
          { type: 'website_visit', confidence: 0.7 }
        ],
        engagement: {
          emailOpens: 5,
          websiteVisits: 3
        }
      };

      const result = engine.calculateScore(leadData);
      expect(result.totalScore).toBeGreaterThan(40);
      expect(['warm', 'cold']).toContain(result.classification);
    });

    test('should classify cold lead correctly', () => {
      const leadData = {
        companySize: 'small',
        industry: 'retail',
        technologies: ['WordPress', 'PHP'],
        signals: [],
        engagement: {
          emailOpens: 1
        }
      };

      const result = engine.calculateScore(leadData);
      expect(result.totalScore).toBeLessThan(60);
      expect(['cold', 'unqualified']).toContain(result.classification);
    });

    test('should include breakdown in result', () => {
      const leadData = {
        companySize: 'medium',
        industry: 'technology',
        technologies: ['React'],
        signals: [],
        engagement: {}
      };

      const result = engine.calculateScore(leadData);
      expect(result.breakdown).toBeDefined();
      expect(result.breakdown.companySize).toBeDefined();
      expect(result.breakdown.industry).toBeDefined();
      expect(result.breakdown.techStack).toBeDefined();
    });

    test('should calculate classification correctly', () => {
      expect(engine.classifyLead(85)).toBe('hot');
      expect(engine.classifyLead(65)).toBe('warm');
      expect(engine.classifyLead(45)).toBe('cold');
      expect(engine.classifyLead(25)).toBe('unqualified');
    });
  });
});
