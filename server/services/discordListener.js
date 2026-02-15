/**
 * Discord Listener Service
 * Monitors Discord servers/channels for buyer intent signals
 */

const axios = require('axios');

class DiscordListener {
  constructor(botToken) {
    this.botToken = botToken;
    this.baseURL = 'https://discord.com/api/v10';
    this.headers = {
      'Authorization': `Bot ${botToken}`,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Search messages in a channel for buyer intent
   * @param {string} channelId - Discord channel ID
   * @param {object} options - Search options
   * @returns {Promise<Array>} High-intent signals
   */
  async searchChannel(channelId, options = {}) {
    try {
      const {
        keywords = ['looking for', 'need', 'searching', 'alternative', 'recommendation'],
        limit = 100,
        beforeMessageId = null
      } = options;

      // Get messages from channel
      const queryParams = new URLSearchParams({
        limit: Math.min(limit, 100)
      });
      
      if (beforeMessageId) {
        queryParams.append('before', beforeMessageId);
      }

      const response = await axios.get(
        `${this.baseURL}/channels/${channelId}/messages?${queryParams}`,
        { headers: this.headers }
      );

      const messages = response.data;

      // Filter and score messages for buyer intent
      const signals = messages
        .map(msg => this.analyzeMessage(msg, keywords))
        .filter(signal => signal.intentScore >= 60); // Only high-intent signals

      return signals;
    } catch (error) {
      if (error.response?.status === 401) {
        throw new Error('Invalid Discord bot token');
      }
      if (error.response?.status === 403) {
        throw new Error('Bot lacks permission to read channel');
      }
      if (error.response?.status === 404) {
        throw new Error('Channel not found');
      }
      throw error;
    }
  }

  /**
   * Search across multiple channels
   * @param {Array<string>} channelIds - Array of channel IDs
   * @param {object} options - Search options
   * @returns {Promise<Array>} Aggregated high-intent signals
   */
  async searchMultipleChannels(channelIds, options = {}) {
    const allSignals = [];
    
    for (const channelId of channelIds) {
      try {
        const signals = await this.searchChannel(channelId, options);
        allSignals.push(...signals);
        
        // Rate limiting: Discord allows 50 requests per second
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Error searching channel ${channelId}:`, error.message);
      }
    }

    // Sort by intent score (highest first)
    return allSignals.sort((a, b) => b.intentScore - a.intentScore);
  }

  /**
   * Get channels in a guild (server)
   * @param {string} guildId - Discord guild ID
   * @returns {Promise<Array>} Text channels
   */
  async getGuildChannels(guildId) {
    try {
      const response = await axios.get(
        `${this.baseURL}/guilds/${guildId}/channels`,
        { headers: this.headers }
      );

      // Filter for text channels (type 0)
      return response.data
        .filter(channel => channel.type === 0)
        .map(channel => ({
          id: channel.id,
          name: channel.name,
          topic: channel.topic
        }));
    } catch (error) {
      if (error.response?.status === 404) {
        throw new Error('Guild not found or bot not in server');
      }
      throw error;
    }
  }

  /**
   * Analyze a Discord message for buyer intent
   * @param {object} message - Discord message object
   * @param {Array<string>} keywords - Keywords to search for
   * @returns {object} Signal with intent score
   */
  analyzeMessage(message, keywords) {
    const content = message.content.toLowerCase();
    let score = 0;

    // Buyer intent keywords (30 points)
    const buyerKeywords = [
      'looking for', 'need help', 'searching for', 'trying to find',
      'anyone know', 'recommendations', 'alternative to', 'better than',
      'should i use', 'vs', 'comparison'
    ];
    if (buyerKeywords.some(kw => content.includes(kw))) {
      score += 30;
    }

    // Urgency signals (25 points)
    const urgencyWords = ['urgent', 'asap', 'quickly', 'now', 'today', 'this week'];
    if (urgencyWords.some(word => content.includes(word))) {
      score += 25;
    }

    // Budget/pricing indicators (20 points)
    const budgetWords = ['price', 'cost', '$', 'budget', 'affordable', 'expensive', 'cheap'];
    if (budgetWords.some(word => content.includes(word))) {
      score += 20;
    }

    // Pain points (15 points)
    const painWords = [
      'struggling', 'difficult', 'hard to', 'problem', 'issue',
      'frustrated', 'broken', 'not working', 'slow', 'bad'
    ];
    if (painWords.some(word => content.includes(word))) {
      score += 15;
    }

    // Decision-making language (10 points)
    const decisionWords = ['should i', 'which one', 'what do you think', 'advice', 'help me choose'];
    if (decisionWords.some(word => content.includes(word))) {
      score += 10;
    }

    // Competitor mentions (bonus points if we detect specific keywords)
    if (keywords.some(kw => content.includes(kw.toLowerCase()))) {
      score += 15;
    }

    // Message length (longer = more context = better lead)
    if (content.length > 100) score += 5;
    if (content.length > 200) score += 5;

    // Extract URLs from message
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urls = content.match(urlRegex) || [];

    // Extract mentions
    const mentions = message.mentions?.users?.map(u => u.username) || [];

    return {
      platform: 'discord',
      id: message.id,
      channelId: message.channel_id,
      author: {
        id: message.author.id,
        username: message.author.username,
        discriminator: message.author.discriminator,
        avatar: message.author.avatar
      },
      content: message.content,
      timestamp: message.timestamp,
      intentScore: Math.min(score, 100),
      signals: {
        hasBuyerIntent: score >= 30,
        hasUrgency: urgencyWords.some(word => content.includes(word)),
        hasBudgetMention: budgetWords.some(word => content.includes(word)),
        hasPainPoints: painWords.some(word => content.includes(word)),
        hasDecisionLanguage: decisionWords.some(word => content.includes(word))
      },
      urls,
      mentions,
      url: `https://discord.com/channels/@me/${message.channel_id}/${message.id}`
    };
  }

  /**
   * Monitor channel in real-time (polling-based)
   * @param {string} channelId - Channel to monitor
   * @param {function} callback - Called with new high-intent signals
   * @param {object} options - Monitor options
   * @returns {object} Stop function
   */
  startMonitoring(channelId, callback, options = {}) {
    const {
      interval = 60000, // 1 minute
      keywords = [],
      minScore = 60
    } = options;

    let lastMessageId = null;
    let isRunning = true;

    const poll = async () => {
      if (!isRunning) return;

      try {
        const signals = await this.searchChannel(channelId, {
          keywords,
          limit: 20,
          beforeMessageId: lastMessageId ? undefined : null
        });

        // Get only new messages
        const newSignals = signals.filter(s => 
          s.intentScore >= minScore && 
          (!lastMessageId || s.id > lastMessageId)
        );

        if (newSignals.length > 0) {
          lastMessageId = newSignals[0].id;
          callback(newSignals);
        }
      } catch (error) {
        console.error('Error monitoring Discord channel:', error.message);
      }

      if (isRunning) {
        setTimeout(poll, interval);
      }
    };

    poll();

    // Return stop function
    return {
      stop: () => {
        isRunning = false;
      }
    };
  }

  /**
   * Demo mode - returns mock Discord signals
   * @returns {Array} Mock signals
   */
  static getDemoSignals() {
    return [
      {
        platform: 'discord',
        id: '1234567890',
        channelId: 'general',
        author: {
          id: 'user123',
          username: 'TechLeadJoe',
          discriminator: '1234',
          avatar: null
        },
        content: 'Looking for a good CRM alternative to Salesforce. Our team needs something simpler and more affordable. Budget is around $500/month.',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        intentScore: 85,
        signals: {
          hasBuyerIntent: true,
          hasUrgency: false,
          hasBudgetMention: true,
          hasPainPoints: true,
          hasDecisionLanguage: true
        },
        urls: [],
        mentions: [],
        url: 'https://discord.com/channels/@me/general/1234567890'
      },
      {
        platform: 'discord',
        id: '1234567891',
        channelId: 'tech-help',
        author: {
          id: 'user456',
          username: 'SarahStartup',
          discriminator: '5678',
          avatar: null
        },
        content: 'Anyone have recommendations for email marketing tools? We\'re a small startup and need something that integrates with Stripe.',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        intentScore: 75,
        signals: {
          hasBuyerIntent: true,
          hasUrgency: false,
          hasBudgetMention: false,
          hasPainPoints: false,
          hasDecisionLanguage: true
        },
        urls: [],
        mentions: [],
        url: 'https://discord.com/channels/@me/tech-help/1234567891'
      }
    ];
  }
}

module.exports = DiscordListener;
