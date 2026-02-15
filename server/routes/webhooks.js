/**
 * Webhook Management Routes
 * Configure and manage webhook endpoints for real-time event notifications
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { protect } = require('../middleware/auth');
const WebhookService = require('../services/webhookNotifications');

/**
 * @route   GET /api/webhooks
 * @desc    List all configured webhooks for the user
 * @access  Private
 */
router.get('/', protect, async (req, res) => {
  try {
    // In a full implementation, webhooks would be stored in database per user
    // For MVP, we'll return configuration template
    res.json({
      webhooks: [],
      supportedEvents: [
        'lead.created',
        'signals.high_intent',
        'lead.score_updated',
        'leads.bulk_import',
        'enrichment.complete',
        'webhook.test'
      ],
      platforms: [
        { id: 'generic', name: 'Generic Webhook', description: 'Any HTTP endpoint' },
        { id: 'slack', name: 'Slack', description: 'Slack incoming webhook' },
        { id: 'discord', name: 'Discord', description: 'Discord webhook URL' }
      ]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * @route   POST /api/webhooks/test
 * @desc    Test a webhook endpoint
 * @access  Private
 */
router.post('/test', [
  protect,
  body('url').isURL().withMessage('Valid webhook URL required'),
  body('platform').optional().isIn(['generic', 'slack', 'discord']).withMessage('Invalid platform')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { url, platform = 'generic' } = req.body;

    const testPayload = {
      event: 'webhook.test',
      timestamp: new Date().toISOString(),
      data: {
        message: 'BuyerSense webhook test successful! 🎉',
        user: req.user.email,
        platform
      }
    };

    let result;
    
    if (platform === 'slack') {
      result = await WebhookService.sendToSlack(url, testPayload.data, 'webhook.test');
    } else if (platform === 'discord') {
      result = await WebhookService.sendToDiscord(url, testPayload.data, 'webhook.test');
    } else {
      result = await WebhookService.send(url, testPayload);
    }

    res.json({
      success: true,
      message: 'Webhook test sent successfully',
      status: result.status,
      platform,
      timestamp: testPayload.timestamp
    });
  } catch (error) {
    res.status(400).json({ 
      success: false,
      error: error.message,
      details: 'Failed to deliver webhook. Check your URL and try again.'
    });
  }
});

/**
 * @route   POST /api/webhooks/send
 * @desc    Send a webhook notification (for testing/manual triggers)
 * @access  Private
 */
router.post('/send', [
  protect,
  body('url').isURL().withMessage('Valid webhook URL required'),
  body('event').notEmpty().withMessage('Event type required'),
  body('data').isObject().withMessage('Data payload required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { url, event, data, platform = 'generic' } = req.body;

    const payload = {
      event,
      timestamp: new Date().toISOString(),
      data
    };

    let result;
    
    if (platform === 'slack') {
      result = await WebhookService.sendToSlack(url, data, event);
    } else if (platform === 'discord') {
      result = await WebhookService.sendToDiscord(url, data, event);
    } else {
      result = await WebhookService.send(url, payload);
    }

    res.json({
      success: true,
      message: 'Webhook sent successfully',
      status: result.status,
      event,
      timestamp: payload.timestamp
    });
  } catch (error) {
    res.status(400).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * @route   POST /api/webhooks/batch
 * @desc    Send webhook to multiple URLs
 * @access  Private
 */
router.post('/batch', [
  protect,
  body('urls').isArray({ min: 1 }).withMessage('At least one webhook URL required'),
  body('event').notEmpty().withMessage('Event type required'),
  body('data').isObject().withMessage('Data payload required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { urls, event, data } = req.body;

    const payload = {
      event,
      timestamp: new Date().toISOString(),
      data
    };

    const results = await WebhookService.sendBatch(urls, payload);
    
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    res.json({
      success: true,
      message: `Batch webhooks sent: ${successful} succeeded, ${failed} failed`,
      total: urls.length,
      successful,
      failed,
      results
    });
  } catch (error) {
    res.status(400).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * @route   POST /api/webhooks/verify
 * @desc    Verify webhook signature
 * @access  Public (used by webhook receivers)
 */
router.post('/verify', [
  body('payload').notEmpty().withMessage('Payload required'),
  body('signature').notEmpty().withMessage('Signature required'),
  body('secret').notEmpty().withMessage('Secret required')
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { payload, signature, secret } = req.body;
    const isValid = WebhookService.verifySignature(payload, signature, secret);

    res.json({
      valid: isValid,
      message: isValid ? 'Signature verified' : 'Invalid signature'
    });
  } catch (error) {
    res.status(400).json({ 
      valid: false,
      error: error.message 
    });
  }
});

module.exports = router;
