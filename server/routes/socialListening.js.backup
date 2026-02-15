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
 * @route   GET /api/social/all
 * @desc    Monitor all platforms for buyer intent signals
 * @access  Private
 */
router.get('/all', auth, async (req, res) => {
  try {
    const { subreddits, keywords } = req.query;
    
    const subredditList = subreddits 
      ? subreddits.split(',').map(s => s.trim())
      : ['saas', 'startups', 'entrepreneur'];
    
    const keywordList = keywords 
      ? keywords.split(',').map(k => k.trim())
      : [];

    // Monitor all platforms in parallel
    const [redditPosts, tweets] = await Promise.all([
      socialListener.monitorReddit(subredditList, keywordList),
      socialListener.monitorTwitter(keywordList)
    ]);

    // Combine and sort by intent score
    const allSignals = [...redditPosts, ...tweets]
      .sort((a, b) => b.intentScore - a.intentScore);

    res.json({
      success: true,
      total: allSignals.length,
      breakdown: {
        reddit: redditPosts.length,
        twitter: tweets.length
      },
      data: allSignals,
      message: allSignals.length === 0 
        ? 'No buyer signals detected across platforms'
        : `Found ${allSignals.length} potential buyers (${redditPosts.length} Reddit, ${tweets.length} Twitter)`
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
