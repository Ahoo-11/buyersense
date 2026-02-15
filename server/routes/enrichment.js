const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const leadEnrichment = require('../services/leadEnrichment');
const socialListener = require('../services/socialListener');

/**
 * @route   POST /api/enrichment/social-to-leads
 * @desc    Convert social signals to enriched leads
 * @access  Private
 */
router.post('/social-to-leads', auth, async (req, res) => {
  try {
    const { signals } = req.body;
    
    if (!signals || !Array.isArray(signals) || signals.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of social signals'
      });
    }

    if (signals.length > 20) {
      return res.status(400).json({
        success: false,
        message: 'Maximum 20 signals can be enriched at once'
      });
    }

    // Enrich signals to lead data
    const enrichedData = await leadEnrichment.batchEnrich(signals, req.user.id);
    
    // Create leads in database
    const results = await leadEnrichment.createLeadsFromEnriched(enrichedData);
    
    const created = results.filter(r => r.status === 'created').length;
    const updated = results.filter(r => r.status === 'updated').length;
    const failed = results.filter(r => r.error).length;

    res.json({
      success: true,
      message: `Enrichment complete: ${created} created, ${updated} updated, ${failed} failed`,
      summary: {
        total: signals.length,
        created,
        updated,
        failed
      },
      leads: results.filter(r => !r.error).map(r => r.lead)
    });
  } catch (error) {
    console.error('Enrichment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error enriching leads from social signals',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/enrichment/auto-scan-and-create
 * @desc    Scan social platforms and automatically create leads
 * @access  Private
 */
router.post('/auto-scan-and-create', auth, async (req, res) => {
  try {
    const { 
      platform = 'all',
      subreddits = ['saas', 'startups', 'entrepreneur'],
      keywords = [],
      minIntentScore = 70
    } = req.body;

    // Scan social platforms
    let signals = [];
    
    if (platform === 'all' || platform === 'reddit') {
      const redditPosts = await socialListener.monitorReddit(subreddits, keywords);
      signals.push(...redditPosts);
    }
    
    if (platform === 'all' || platform === 'twitter') {
      const tweets = await socialListener.monitorTwitter(keywords);
      signals.push(...tweets);
    }

    // Filter by intent score
    const highIntentSignals = signals.filter(s => s.intentScore >= minIntentScore);

    if (highIntentSignals.length === 0) {
      return res.json({
        success: true,
        message: 'No high-intent signals found',
        summary: {
          scanned: signals.length,
          highIntent: 0,
          created: 0,
          updated: 0
        }
      });
    }

    // Enrich and create leads (limit to top 10 to avoid overwhelming)
    const topSignals = highIntentSignals
      .sort((a, b) => b.intentScore - a.intentScore)
      .slice(0, 10);

    const enrichedData = await leadEnrichment.batchEnrich(topSignals, req.user.id);
    const results = await leadEnrichment.createLeadsFromEnriched(enrichedData);
    
    const created = results.filter(r => r.status === 'created').length;
    const updated = results.filter(r => r.status === 'updated').length;

    res.json({
      success: true,
      message: `Auto-scan complete: ${created} new leads created, ${updated} existing leads updated`,
      summary: {
        scanned: signals.length,
        highIntent: highIntentSignals.length,
        processed: topSignals.length,
        created,
        updated
      },
      leads: results.filter(r => !r.error).map(r => r.lead)
    });
  } catch (error) {
    console.error('Auto-scan error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during auto-scan and lead creation',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/enrichment/single-lead
 * @desc    Enrich a single social signal into a lead
 * @access  Private
 */
router.post('/single-lead', auth, async (req, res) => {
  try {
    const { signal } = req.body;
    
    if (!signal) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a social signal object'
      });
    }

    // Enrich signal
    const enrichedData = await leadEnrichment.enrichFromSocialSignal(signal, req.user.id);
    
    // Create lead
    const results = await leadEnrichment.createLeadsFromEnriched([enrichedData]);
    
    if (results[0].error) {
      return res.status(500).json({
        success: false,
        message: 'Error creating lead',
        error: results[0].error
      });
    }

    res.json({
      success: true,
      message: `Lead ${results[0].status === 'created' ? 'created' : 'updated'} successfully`,
      lead: results[0].lead,
      status: results[0].status
    });
  } catch (error) {
    console.error('Single lead enrichment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error enriching lead',
      error: error.message
    });
  }
});

module.exports = router;
