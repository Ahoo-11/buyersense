const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const socialListener = require('../services/socialListener');

/**
 * @route   GET /api/social/reddit
 * @desc    Monitor Reddit for buyer intent signals
 * @access  Private
 */
router.get('/reddit', auth, async (req, res) => {
  try {
    const { subreddits, keywords } = req.query;
    
    const subredditList = subreddits 
      ? subreddits.split(',').map(s => s.trim())
      : ['saas', 'startups', 'entrepreneur', 'smallbusiness', 'marketing'];
    
    const keywordList = keywords 
      ? keywords.split(',').map(k => k.trim())
      : [];

    const posts = await socialListener.monitorReddit(subredditList, keywordList);

    res.json({
      success: true,
      count: posts.length,
      data: posts,
      message: posts.length === 0 
        ? 'No buyer signals detected in the last 24 hours'
        : `Found ${posts.length} potential buyers`
    });
  } catch (error) {
    console.error('Reddit monitoring error:', error);
    res.status(500).json({
      success: false,
      message: 'Error monitoring Reddit',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/social/twitter
 * @desc    Monitor Twitter for buyer intent signals
 * @access  Private
 */
router.get('/twitter', auth, async (req, res) => {
  try {
    const { keywords } = req.query;
    
    const keywordList = keywords 
      ? keywords.split(',').map(k => k.trim())
      : [];

    const tweets = await socialListener.monitorTwitter(keywordList);

    res.json({
      success: true,
      count: tweets.length,
      data: tweets,
      message: tweets.length === 0 
        ? 'No buyer signals detected on Twitter'
        : `Found ${tweets.length} potential buyers`
    });
  } catch (error) {
    console.error('Twitter monitoring error:', error);
    res.status(500).json({
      success: false,
      message: 'Error monitoring Twitter',
      error: error.message
    });
  }
});


/**
 * @route   GET /api/social/discord
 * @desc    Search Discord channels for buyer intent
 * @query   channelIds (comma-separated), keywords, limit
 * @access  Private
 */
router.get('/discord', auth, async (req, res) => {
  try {
    const { 
      channelIds,
      keywords = 'crm,sales,marketing,automation',
      limit = 20
    } = req.query;

    // Demo mode if no bot token
    const botToken = process.env.DISCORD_BOT_TOKEN;
    if (!botToken) {
      const DiscordListener = require('../services/discordListener');
      return res.json({
        success: true,
        demoMode: true,
        signals: DiscordListener.getDemoSignals(),
        message: 'Demo mode: Configure DISCORD_BOT_TOKEN in .env for live monitoring'
      });
    }

    // Validate channelIds
    if (!channelIds) {
      return res.status(400).json({
        success: false,
        message: 'channelIds parameter required (comma-separated list)'
      });
    }

    const DiscordListener = require('../services/discordListener');
    const listener = new DiscordListener(botToken);
    
    const channelIdArray = channelIds.split(',').map(id => id.trim());
    const keywordArray = keywords.split(',').map(kw => kw.trim());

    const signals = await listener.searchMultipleChannels(channelIdArray, {
      keywords: keywordArray,
      limit: parseInt(limit)
    });

    res.json({
      success: true,
      demoMode: false,
      count: signals.length,
      signals,
      message: signals.length === 0 
        ? 'No high-intent buyer signals found in Discord channels'
        : `Found ${signals.length} potential buyers in Discord`
    });
  } catch (error) {
    console.error('Discord monitoring error:', error);
    res.status(500).json({
      success: false,
      message: 'Error monitoring Discord',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/social/discord/channels/:guildId
 * @desc    Get text channels in a Discord server
 * @params  guildId - Discord server/guild ID
 * @access  Private
 */
router.get('/discord/channels/:guildId', auth, async (req, res) => {
  try {
    const { guildId } = req.params;
    const botToken = process.env.DISCORD_BOT_TOKEN;

    if (!botToken) {
      return res.status(400).json({
        success: false,
        message: 'DISCORD_BOT_TOKEN not configured. Add it to .env file.'
      });
    }

    const DiscordListener = require('../services/discordListener');
    const listener = new DiscordListener(botToken);
    
    const channels = await listener.getGuildChannels(guildId);

    res.json({
      success: true,
      guildId,
      count: channels.length,
      channels,
      message: `Found ${channels.length} text channels`
    });
  } catch (error) {
    console.error('Error fetching Discord channels:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching Discord channels',
      error: error.message
    });
  }
});


/**
 * @route   GET /api/social/all
 * @desc    Monitor all platforms for buyer intent signals
 * @access  Private
 */
router.get('/all', auth, async (req, res) => {
  try {
    const { subreddits, keywords, channelIds } = req.query;
    
    const subredditList = subreddits 
      ? subreddits.split(',').map(s => s.trim())
      : ['saas', 'startups', 'entrepreneur'];
    
    const keywordList = keywords 
      ? keywords.split(',').map(k => k.trim())
      : [];

    // Monitor Reddit and Twitter in parallel
    const [redditPosts, tweets] = await Promise.all([
      socialListener.monitorReddit(subredditList, keywordList),
      socialListener.monitorTwitter(keywordList)
    ]);

    // Add Discord monitoring if channelIds provided
    let discordSignals = [];
    if (channelIds && process.env.DISCORD_BOT_TOKEN) {
      const DiscordListener = require('../services/discordListener');
      const discordListener = new DiscordListener(process.env.DISCORD_BOT_TOKEN);
      const channelIdArray = channelIds.split(',').map(id => id.trim());
      
      try {
        discordSignals = await discordListener.searchMultipleChannels(channelIdArray, {
          keywords: keywordList,
          limit: 20
        });
      } catch (error) {
        console.error('Discord monitoring error:', error.message);
      }
    } else if (channelIds) {
      // Demo mode
      const DiscordListener = require('../services/discordListener');
      discordSignals = DiscordListener.getDemoSignals();
    }

    // Combine all signals and sort by intent score
    const allSignals = [...redditPosts, ...tweets, ...discordSignals]
      .sort((a, b) => b.intentScore - a.intentScore);

    res.json({
      success: true,
      total: allSignals.length,
      breakdown: {
        reddit: redditPosts.length,
        twitter: tweets.length,
        discord: discordSignals.length
      },
      data: allSignals,
      message: allSignals.length === 0 
        ? 'No buyer signals detected across platforms'
        : `Found ${allSignals.length} potential buyers (${redditPosts.length} Reddit, ${tweets.length} Twitter, ${discordSignals.length} Discord)`
    });
  } catch (error) {
    console.error('Social monitoring error:', error);
    res.status(500).json({
      success: false,
      message: 'Error monitoring social platforms',
      error: error.message
    });
  }
});

/**
 * @route   GET /api/social/status
 * @desc    Check social listening service status
 * @access  Private
 */
router.get('/status', auth, (req, res) => {
  const status = {
    reddit: {
      configured: !!(process.env.REDDIT_CLIENT_ID && process.env.REDDIT_CLIENT_SECRET),
      demoMode: !(process.env.REDDIT_CLIENT_ID && process.env.REDDIT_CLIENT_SECRET)
    },
    twitter: {
      configured: !!process.env.TWITTER_BEARER_TOKEN,
      demoMode: !process.env.TWITTER_BEARER_TOKEN
    },
    discord: {
      configured: !!process.env.DISCORD_BOT_TOKEN,
      demoMode: !process.env.DISCORD_BOT_TOKEN
    }
  };

  res.json({
    success: true,
    status,
    message: 'Social listening service is running. Configure API keys in .env to enable live monitoring.',
    note: 'Demo mode returns mock data. Set REDDIT_CLIENT_ID, REDDIT_CLIENT_SECRET, TWITTER_BEARER_TOKEN to enable real-time monitoring.'
  });
});

module.exports = router;
