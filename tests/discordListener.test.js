/**
 * Discord Listener Service Tests
 */

const DiscordListener = require('../server/services/discordListener');

describe('Discord Listener Service', () => {
  describe('Demo Mode', () => {
    it('should return demo signals', () => {
      const signals = DiscordListener.getDemoSignals();
      
      expect(signals).toBeDefined();
      expect(Array.isArray(signals)).toBe(true);
      expect(signals.length).toBeGreaterThan(0);
      
      // Check signal structure
      signals.forEach(signal => {
        expect(signal).toHaveProperty('platform', 'discord');
        expect(signal).toHaveProperty('id');
        expect(signal).toHaveProperty('author');
        expect(signal).toHaveProperty('content');
        expect(signal).toHaveProperty('intentScore');
        expect(signal).toHaveProperty('signals');
        expect(signal).toHaveProperty('url');
      });
    });

    it('should have realistic intent scores', () => {
      const signals = DiscordListener.getDemoSignals();
      
      signals.forEach(signal => {
        expect(signal.intentScore).toBeGreaterThanOrEqual(60);
        expect(signal.intentScore).toBeLessThanOrEqual(100);
      });
    });
  });

  describe('Message Analysis', () => {
    let listener;

    beforeAll(() => {
      listener = new DiscordListener('fake-bot-token');
    });

    it('should score buyer intent keywords highly', () => {
      const message = {
        id: '123',
        channel_id: 'general',
        author: { id: '1', username: 'test', discriminator: '0001', avatar: null },
        content: 'Looking for a CRM alternative to Salesforce',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const signal = listener.analyzeMessage(message, []);
      expect(signal.intentScore).toBeGreaterThanOrEqual(30);
      expect(signal.signals.hasBuyerIntent).toBe(true);
    });

    it('should detect urgency signals', () => {
      const message = {
        id: '124',
        channel_id: 'general',
        author: { id: '1', username: 'test', discriminator: '0001', avatar: null },
        content: 'Need help finding a tool ASAP for our project',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const signal = listener.analyzeMessage(message, []);
      expect(signal.signals.hasUrgency).toBe(true);
      expect(signal.intentScore).toBeGreaterThan(50);
    });

    it('should detect budget discussions', () => {
      const message = {
        id: '125',
        channel_id: 'general',
        author: { id: '1', username: 'test', discriminator: '0001', avatar: null },
        content: 'What is the pricing for tools like this? Budget is $500/month',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const signal = listener.analyzeMessage(message, []);
      expect(signal.signals.hasBudgetMention).toBe(true);
    });

    it('should detect pain points', () => {
      const message = {
        id: '126',
        channel_id: 'general',
        author: { id: '1', username: 'test', discriminator: '0001', avatar: null },
        content: 'Our current CRM is so slow and frustrating to use',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const signal = listener.analyzeMessage(message, []);
      expect(signal.signals.hasPainPoints).toBe(true);
    });

    it('should detect decision-making language', () => {
      const message = {
        id: '127',
        channel_id: 'general',
        author: { id: '1', username: 'test', discriminator: '0001', avatar: null },
        content: 'Should I use HubSpot or Salesforce? Need advice',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const signal = listener.analyzeMessage(message, []);
      expect(signal.signals.hasDecisionLanguage).toBe(true);
    });

    it('should give bonus points for keyword matches', () => {
      const message = {
        id: '128',
        channel_id: 'general',
        author: { id: '1', username: 'test', discriminator: '0001', avatar: null },
        content: 'Looking for a CRM solution for marketing automation',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const signalWithKeywords = listener.analyzeMessage(message, ['crm', 'marketing']);
      const signalWithoutKeywords = listener.analyzeMessage(message, []);

      expect(signalWithKeywords.intentScore).toBeGreaterThan(signalWithoutKeywords.intentScore);
    });

    it('should extract URLs from messages', () => {
      const message = {
        id: '129',
        channel_id: 'general',
        author: { id: '1', username: 'test', discriminator: '0001', avatar: null },
        content: 'Check out https://example.com and https://test.io',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const signal = listener.analyzeMessage(message, []);
      expect(signal.urls.length).toBe(2);
      expect(signal.urls).toContain('https://example.com');
      expect(signal.urls).toContain('https://test.io');
    });

    it('should score low-quality messages lower', () => {
      const lowQualityMessage = {
        id: '130',
        channel_id: 'general',
        author: { id: '1', username: 'test', discriminator: '0001', avatar: null },
        content: 'lol nice',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const signal = listener.analyzeMessage(lowQualityMessage, []);
      expect(signal.intentScore).toBeLessThan(30);
    });

    it('should reward longer, more detailed messages', () => {
      const shortMessage = {
        id: '131',
        channel_id: 'general',
        author: { id: '1', username: 'test', discriminator: '0001', avatar: null },
        content: 'Looking for CRM',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const longMessage = {
        id: '132',
        channel_id: 'general',
        author: { id: '1', username: 'test', discriminator: '0001', avatar: null },
        content: 'Looking for a comprehensive CRM solution that can handle our growing sales team. We need something with good reporting, email integration, and pipeline management. Budget is flexible but prefer under $1000/month for 10 users.',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const shortSignal = listener.analyzeMessage(shortMessage, ['crm']);
      const longSignal = listener.analyzeMessage(longMessage, ['crm']);

      expect(longSignal.intentScore).toBeGreaterThan(shortSignal.intentScore);
    });

    it('should cap intent score at 100', () => {
      const message = {
        id: '133',
        channel_id: 'general',
        author: { id: '1', username: 'test', discriminator: '0001', avatar: null },
        content: 'URGENT: Looking for CRM alternative to Salesforce ASAP. Budget $5000. Current tool is broken and slow. Need recommendations today. Should I use HubSpot or alternatives? Anyone have advice? We are struggling with this problem.',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const signal = listener.analyzeMessage(message, ['crm', 'salesforce']);
      expect(signal.intentScore).toBeLessThanOrEqual(100);
    });
  });

  describe('Signal Structure', () => {
    let listener;

    beforeAll(() => {
      listener = new DiscordListener('fake-bot-token');
    });

    it('should return properly formatted signals', () => {
      const message = {
        id: '134',
        channel_id: 'general',
        author: { 
          id: '1', 
          username: 'testuser', 
          discriminator: '1234', 
          avatar: 'avatar123' 
        },
        content: 'Looking for help',
        timestamp: new Date().toISOString(),
        mentions: { users: [] }
      };

      const signal = listener.analyzeMessage(message, []);

      expect(signal).toMatchObject({
        platform: 'discord',
        id: '134',
        channelId: 'general',
        author: {
          id: '1',
          username: 'testuser',
          discriminator: '1234',
          avatar: 'avatar123'
        },
        signals: {
          hasBuyerIntent: expect.any(Boolean),
          hasUrgency: expect.any(Boolean),
          hasBudgetMention: expect.any(Boolean),
          hasPainPoints: expect.any(Boolean),
          hasDecisionLanguage: expect.any(Boolean)
        }
      });

      expect(signal.url).toContain('discord.com/channels');
    });
  });
});
