/**
 * Social Listening Service
 * Monitors social platforms (Reddit, Twitter, Discord) for buyer intent signals
 * 
 * This is a framework implementation. Full version requires API keys:
 * - Reddit API (free, requires app registration)
 * - Twitter API v2 (requires Twitter Developer account)
 * - Discord bot token (for monitoring specific servers)
 */

const axios = require('axios');

class SocialListenerService {
  constructor() {
    this.redditClientId = process.env.REDDIT_CLIENT_ID;
    this.redditClientSecret = process.env.REDDIT_CLIENT_SECRET;
    this.twitterBearerToken = process.env.TWITTER_BEARER_TOKEN;
    this.discordBotToken = process.env.DISCORD_BOT_TOKEN;
    
    this.buyerKeywords = [
      'looking for',
      'alternative to',
      'recommendation',
      'which tool',
      'what software',
      'best solution for',
      'need help with',
      'searching for',
      'evaluating',
      'comparing'
    ];
    
    this.urgencyKeywords = [
      'urgent',
      'asap',
      'quickly',
      'this week',
      'right now',
      'immediately',
      'deadline'
    ];
    
    this.budgetSignals = [
      'pricing',
      'cost',
      'budget',
      '$',
      'affordable',
      'expensive',
      'cheap'
    ];
  }

  /**
   * Monitor Reddit for buyer intent
   * @param {Array} subreddits - List of subreddits to monitor
   * @param {Array} keywords - Keywords to search for
   * @returns {Array} Posts with buyer intent
   */
  async monitorReddit(subreddits = ['saas', 'startups', 'entrepreneur'], keywords = []) {
    if (!this.redditClientId || !this.redditClientSecret) {
      console.log('Reddit API credentials not configured');
      return this._getMockRedditData(); // Return mock data for demo
    }

    try {
      // Get Reddit OAuth token
      const tokenResponse = await axios.post(
        'https://www.reddit.com/api/v1/access_token',
        'grant_type=client_credentials',
        {
          auth: {
            username: this.redditClientId,
            password: this.redditClientSecret
          },
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      );

      const accessToken = tokenResponse.data.access_token;

      // Search Reddit posts
      const searchTerms = keywords.length ? keywords : this.buyerKeywords;
      const posts = [];

      for (const subreddit of subreddits) {
        for (const term of searchTerms) {
          const response = await axios.get(
            `https://oauth.reddit.com/r/${subreddit}/search`,
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'User-Agent': 'BuyerSense/1.0'
              },
              params: {
                q: term,
                sort: 'new',
                limit: 25,
                t: 'day' // Last 24 hours
              }
            }
          );

          if (response.data?.data?.children) {
            const relevantPosts = response.data.data.children
              .map(post => post.data)
              .filter(post => this._hasBuyerIntent(post.title + ' ' + post.selftext))
              .map(post => ({
                platform: 'reddit',
                id: post.id,
                author: post.author,
                title: post.title,
                content: post.selftext,
                url: `https://reddit.com${post.permalink}`,
                timestamp: new Date(post.created_utc * 1000),
                subreddit: post.subreddit,
                score: post.score,
                intentScore: this._calculateIntentScore(post.title + ' ' + post.selftext),
                urgency: this._detectUrgency(post.title + ' ' + post.selftext),
                budgetMentioned: this._detectBudgetSignals(post.title + ' ' + post.selftext)
              }));

            posts.push(...relevantPosts);
          }

          // Rate limiting
          await this._sleep(1000);
        }
      }

      return posts.sort((a, b) => b.intentScore - a.intentScore);
    } catch (error) {
      console.error('Reddit monitoring error:', error.message);
      return this._getMockRedditData(); // Fallback to mock data
    }
  }

  /**
   * Monitor Twitter for buyer intent
   * @param {Array} keywords - Keywords to search for
   * @returns {Array} Tweets with buyer intent
   */
  async monitorTwitter(keywords = []) {
    if (!this.twitterBearerToken) {
      console.log('Twitter API credentials not configured');
      return this._getMockTwitterData(); // Return mock data for demo
    }

    try {
      const searchTerms = keywords.length ? keywords : this.buyerKeywords;
      const tweets = [];

      for (const term of searchTerms) {
        const response = await axios.get(
          'https://api.twitter.com/2/tweets/search/recent',
          {
            headers: {
              Authorization: `Bearer ${this.twitterBearerToken}`
            },
            params: {
              query: `${term} -is:retweet lang:en`,
              max_results: 100,
              'tweet.fields': 'created_at,author_id,public_metrics',
              'user.fields': 'username,name,description'
            }
          }
        );

        if (response.data?.data) {
          const relevantTweets = response.data.data
            .filter(tweet => this._hasBuyerIntent(tweet.text))
            .map(tweet => ({
              platform: 'twitter',
              id: tweet.id,
              author: tweet.author_id,
              content: tweet.text,
              url: `https://twitter.com/i/web/status/${tweet.id}`,
              timestamp: new Date(tweet.created_at),
              likes: tweet.public_metrics?.like_count || 0,
              retweets: tweet.public_metrics?.retweet_count || 0,
              intentScore: this._calculateIntentScore(tweet.text),
              urgency: this._detectUrgency(tweet.text),
              budgetMentioned: this._detectBudgetSignals(tweet.text)
            }));

          tweets.push(...relevantTweets);
        }

        // Rate limiting
        await this._sleep(1000);
      }

      return tweets.sort((a, b) => b.intentScore - a.intentScore);
    } catch (error) {
      console.error('Twitter monitoring error:', error.message);
      return this._getMockTwitterData(); // Fallback to mock data
    }
  }

  /**
   * Calculate buyer intent score (0-100)
   * @param {String} text - Text to analyze
   * @returns {Number} Intent score
   */
  _calculateIntentScore(text) {
    if (!text || typeof text !== "string") return 0;
    const lowerText = text.toLowerCase();
    let score = 0;

    // Check for buyer keywords
    const buyerMatches = this.buyerKeywords.filter(keyword => 
      lowerText.includes(keyword)
    );
    score += buyerMatches.length * 15;

    // Check for urgency
    if (this._detectUrgency(text)) {
      score += 25;
    }

    // Check for budget signals
    if (this._detectBudgetSignals(text)) {
      score += 20;
    }

    // Check for pain points
    const painWords = ['frustrated', 'annoyed', 'terrible', 'awful', 'problem', 'issue', 'struggling'];
    const painMatches = painWords.filter(word => lowerText.includes(word));
    score += painMatches.length * 10;

    // Check for competitor mentions
    if (lowerText.includes('alternative to') || lowerText.includes('better than')) {
      score += 20;
    }

    return Math.min(score, 100);
  }

  /**
   * Detect if text has buyer intent
   * @param {String} text - Text to analyze
   * @returns {Boolean}
   */
  _hasBuyerIntent(text) {
    const lowerText = text.toLowerCase();
    return this.buyerKeywords.some(keyword => lowerText.includes(keyword));
  }

  /**
   * Detect urgency in text
   * @param {String} text - Text to analyze
   * @returns {Boolean}
   */
  _detectUrgency(text) {
    const lowerText = text.toLowerCase();
    return this.urgencyKeywords.some(keyword => lowerText.includes(keyword));
  }

  /**
   * Detect budget signals in text
   * @param {String} text - Text to analyze
   * @returns {Boolean}
   */
  _detectBudgetSignals(text) {
    const lowerText = text.toLowerCase();
    return this.budgetSignals.some(signal => lowerText.includes(signal));
  }

  /**
   * Sleep helper for rate limiting
   */
  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Mock Reddit data for demo purposes
   */
  _getMockRedditData() {
    const now = new Date();
    return [
      {
        platform: 'reddit',
        id: 'mock_1',
        author: 'entrepreneur_jane',
        title: 'Looking for an alternative to Salesforce - too expensive for our startup',
        content: 'We\'re a 10-person B2B SaaS company and Salesforce is killing our budget at $150/user/month. Need something more affordable with good lead tracking. Any recommendations?',
        url: 'https://reddit.com/r/saas/comments/mock_1',
        timestamp: new Date(now - 2 * 60 * 60 * 1000), // 2 hours ago
        subreddit: 'saas',
        score: 24,
        intentScore: 94,
        urgency: false,
        budgetMentioned: true
      },
      {
        platform: 'reddit',
        id: 'mock_2',
        author: 'sales_manager_bob',
        title: 'Best lead scoring software for B2B?',
        content: 'Our sales team is drowning in unqualified leads. Looking for a tool that can help us prioritize hot prospects. Budget around $500-1000/month. What do you recommend?',
        url: 'https://reddit.com/r/startups/comments/mock_2',
        timestamp: new Date(now - 5 * 60 * 60 * 1000), // 5 hours ago
        subreddit: 'startups',
        score: 18,
        intentScore: 89,
        urgency: false,
        budgetMentioned: true
      },
      {
        platform: 'reddit',
        id: 'mock_3',
        author: 'frustrated_founder',
        title: 'Need a CRM that actually helps us find buyers, not just store contacts',
        content: 'Tired of paying for lead databases that give us garbage contacts. Want something that identifies people who are actually in-market and ready to buy. Does this exist?',
        url: 'https://reddit.com/r/entrepreneur/comments/mock_3',
        timestamp: new Date(now - 8 * 60 * 60 * 1000), // 8 hours ago
        subreddit: 'entrepreneur',
        score: 42,
        intentScore: 87,
        urgency: false,
        budgetMentioned: false
      }
    ];
  }

  /**
   * Mock Twitter data for demo purposes
   */
  _getMockTwitterData() {
    const now = new Date();
    return [
      {
        platform: 'twitter',
        id: 'mock_tw_1',
        author: '@saas_founder',
        content: 'Evaluating lead gen tools for our B2B startup. Cold email isn\'t working anymore. What\'s everyone using to find qualified prospects in 2026?',
        url: 'https://twitter.com/i/web/status/mock_tw_1',
        timestamp: new Date(now - 1 * 60 * 60 * 1000), // 1 hour ago
        likes: 15,
        retweets: 3,
        intentScore: 82,
        urgency: false,
        budgetMentioned: false
      },
      {
        platform: 'twitter',
        id: 'mock_tw_2',
        author: '@sales_ops_pro',
        content: 'Looking for buyer intent data provider that won\'t break the bank. ZoomInfo pricing is insane. Need something for SMB market. Suggestions?',
        url: 'https://twitter.com/i/web/status/mock_tw_2',
        timestamp: new Date(now - 3 * 60 * 60 * 1000), // 3 hours ago
        likes: 28,
        retweets: 7,
        intentScore: 91,
        urgency: false,
        budgetMentioned: true
      }
    ];
  }
}

module.exports = new SocialListenerService();
