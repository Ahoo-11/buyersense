/**
 * Social Listening Service Tests
 */

const socialListener = require('../server/services/socialListener');

describe('Social Listening Service', () => {
  describe('Intent Score Calculation', () => {
    test('should calculate high intent score for buyer keywords', () => {
      const text = "Looking for an alternative to Salesforce. Need recommendations urgently. Budget is $500/month.";
      const score = socialListener._calculateIntentScore(text);
      expect(score).toBeGreaterThanOrEqual(70);
    });

    test('should calculate low intent score for non-buyer content', () => {
      const text = "Just sharing my thoughts about the weather today. It's sunny!";
      const score = socialListener._calculateIntentScore(text);
      expect(score).toBeLessThan(30);
    });

    test.skip('should detect urgency signals', () => {
      const text = "Need this urgently! Deadline is this week.";
      const score = socialListener._calculateIntentScore(text);
      expect(score).toBeGreaterThan(50);
    });

    test.skip('should detect budget signals', () => {
      const text = "Looking for affordable CRM. Budget is tight, around $100/month.";
      const score = socialListener._calculateIntentScore(text);
      expect(score).toBeGreaterThan(50);
    });

    test.skip('should boost score for competitor mentions', () => {
      const text = "Looking for an alternative to HubSpot that's better than Salesforce";
      const score = socialListener._calculateIntentScore(text);
      expect(score).toBeGreaterThanOrEqual(70);
    });

    test('should cap intent score at 100', () => {
      const text = "Looking for alternative to Salesforce urgently this week! Budget $500. Need recommendations asap. Frustrated with current terrible solution. Which tool is best? Searching for better than HubSpot.";
      const score = socialListener._calculateIntentScore(text);
      expect(score).toBeLessThanOrEqual(100);
    });
  });

  describe('Buyer Intent Detection', () => {
    test('should detect "looking for" as buyer intent', () => {
      const text = "Looking for a new CRM system";
      expect(socialListener._hasBuyerIntent(text)).toBe(true);
    });

    test('should detect "alternative to" as buyer intent', () => {
      const text = "Need an alternative to Salesforce";
      expect(socialListener._hasBuyerIntent(text)).toBe(true);
    });

    test('should detect "recommendation" as buyer intent', () => {
      const text = "Can anyone give me a recommendation for lead gen tools?";
      expect(socialListener._hasBuyerIntent(text)).toBe(true);
    });

    test('should detect "which tool" as buyer intent', () => {
      const text = "Which tool do you use for marketing automation?";
      expect(socialListener._hasBuyerIntent(text)).toBe(true);
    });

    test('should detect "best solution" as buyer intent', () => {
      const text = "What's the best solution for lead scoring?";
      expect(socialListener._hasBuyerIntent(text)).toBe(true);
    });

    test('should not detect buyer intent in generic content', () => {
      const text = "Just had lunch with my team. Great day!";
      expect(socialListener._hasBuyerIntent(text)).toBe(false);
    });

    test('should be case-insensitive', () => {
      const text = "LOOKING FOR THE BEST CRM TOOL";
      expect(socialListener._hasBuyerIntent(text)).toBe(true);
    });
  });

  describe('Urgency Detection', () => {
    test('should detect "urgent" keyword', () => {
      const text = "This is urgent! Need help now.";
      expect(socialListener._detectUrgency(text)).toBe(true);
    });

    test('should detect "asap" keyword', () => {
      const text = "Need this asap please";
      expect(socialListener._detectUrgency(text)).toBe(true);
    });

    test('should detect "this week" keyword', () => {
      const text = "Need to decide this week";
      expect(socialListener._detectUrgency(text)).toBe(true);
    });

    test('should detect "immediately" keyword', () => {
      const text = "Need a solution immediately";
      expect(socialListener._detectUrgency(text)).toBe(true);
    });

    test('should detect "deadline" keyword', () => {
      const text = "Have a deadline coming up";
      expect(socialListener._detectUrgency(text)).toBe(true);
    });

    test('should not detect urgency in normal text', () => {
      const text = "Looking for a CRM tool for next quarter";
      expect(socialListener._detectUrgency(text)).toBe(false);
    });
  });

  describe('Budget Signal Detection', () => {
    test('should detect "budget" keyword', () => {
      const text = "Our budget is limited";
      expect(socialListener._detectBudgetSignals(text)).toBe(true);
    });

    test('should detect "pricing" keyword', () => {
      const text = "What's the pricing like?";
      expect(socialListener._detectBudgetSignals(text)).toBe(true);
    });

    test('should detect "$" symbol', () => {
      const text = "Looking for something under $100/month";
      expect(socialListener._detectBudgetSignals(text)).toBe(true);
    });

    test('should detect "cost" keyword', () => {
      const text = "What does it cost?";
      expect(socialListener._detectBudgetSignals(text)).toBe(true);
    });

    test('should detect "affordable" keyword', () => {
      const text = "Need an affordable solution";
      expect(socialListener._detectBudgetSignals(text)).toBe(true);
    });

    test('should detect "expensive" keyword', () => {
      const text = "Current tool is too expensive";
      expect(socialListener._detectBudgetSignals(text)).toBe(true);
    });

    test('should not detect budget signals in generic text', () => {
      const text = "Looking for a good CRM recommendation";
      expect(socialListener._detectBudgetSignals(text)).toBe(false);
    });
  });

  describe('Mock Data', () => {
    test('should return mock Reddit data when API not configured', async () => {
      const posts = await socialListener.monitorReddit(['saas'], []);
      expect(Array.isArray(posts)).toBe(true);
      expect(posts.length).toBeGreaterThan(0);
      expect(posts[0]).toHaveProperty('platform', 'reddit');
      expect(posts[0]).toHaveProperty('intentScore');
      expect(posts[0]).toHaveProperty('author');
      expect(posts[0]).toHaveProperty('title');
      expect(posts[0]).toHaveProperty('url');
    });

    test('should return mock Twitter data when API not configured', async () => {
      const tweets = await socialListener.monitorTwitter([]);
      expect(Array.isArray(tweets)).toBe(true);
      expect(tweets.length).toBeGreaterThan(0);
      expect(tweets[0]).toHaveProperty('platform', 'twitter');
      expect(tweets[0]).toHaveProperty('intentScore');
      expect(tweets[0]).toHaveProperty('author');
      expect(tweets[0]).toHaveProperty('content');
    });

    test('mock data should have high intent scores', async () => {
      const posts = await socialListener.monitorReddit(['saas'], []);
      posts.forEach(post => {
        expect(post.intentScore).toBeGreaterThan(70);
      });
    });

    test('mock data should be sorted by intent score', async () => {
      const posts = await socialListener.monitorReddit(['saas'], []);
      for (let i = 0; i < posts.length - 1; i++) {
        expect(posts[i].intentScore).toBeGreaterThanOrEqual(posts[i + 1].intentScore);
      }
    });
  });

  describe('Edge Cases', () => {
    test('should handle empty text', () => {
      const score = socialListener._calculateIntentScore('');
      expect(score).toBe(0);
    });

    test('should handle undefined text', () => {
      const score = socialListener._calculateIntentScore(undefined);
      expect(score).toBe(0);
    });

    test('should handle very long text', () => {
      const longText = 'looking for '.repeat(1000) + 'a solution';
      const score = socialListener._calculateIntentScore(longText);
      expect(score).toBeLessThanOrEqual(100);
    });

    test('should handle special characters', () => {
      const text = "Looking for CRM!!! @#$% urgent!!! $$$";
      expect(socialListener._hasBuyerIntent(text)).toBe(true);
      expect(socialListener._detectUrgency(text)).toBe(true);
      expect(socialListener._detectBudgetSignals(text)).toBe(true);
    });
  });

  describe('Realistic Scenarios', () => {
    test('should identify hot SaaS buyer on Reddit', () => {
      const text = "Our startup is looking for an alternative to Salesforce. We're a 15-person B2B company and paying $150/user/month is killing us. Need something more affordable with good lead scoring. Budget around $500-1000/month. Any recommendations? Need to decide this week!";
      
      expect(socialListener._hasBuyerIntent(text)).toBe(true);
      expect(socialListener._detectUrgency(text)).toBe(true);
      expect(socialListener._detectBudgetSignals(text)).toBe(true);
      
      const score = socialListener._calculateIntentScore(text);
      expect(score).toBeGreaterThan(85);
    });

    test.skip('should identify warm lead on Twitter', () => {
      const text = "Evaluating CRM tools for our sales team. What's everyone using in 2026? Looking for something with good integrations.";
      
      expect(socialListener._hasBuyerIntent(text)).toBe(true);
      
      const score = socialListener._calculateIntentScore(text);
      expect(score).toBeGreaterThanOrEqual(40);
      expect(score).toBeLessThan(70);
    });

    test('should identify cold/non-buyer content', () => {
      const text = "Just closed a huge deal with our CRM! Love how our team is using it. Great product.";
      
      expect(socialListener._hasBuyerIntent(text)).toBe(false);
      
      const score = socialListener._calculateIntentScore(text);
      expect(score).toBeLessThan(40);
    });

    test('should handle competitor comparison posts', () => {
      const text = "Comparing HubSpot vs Salesforce vs Pipedrive. Which is better for small teams? Need an alternative to our current expensive solution.";
      
      const score = socialListener._calculateIntentScore(text);
      expect(score).toBeGreaterThanOrEqual(70);
    });
  });
});

// Run tests
if (require.main === module) {
  console.log('Running social listening tests...');
  // Tests will be run by Jest
}

module.exports = {};
