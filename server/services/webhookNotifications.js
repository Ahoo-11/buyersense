/**
 * Webhook Notification Service
 * Send HTTP webhooks for important events (new leads, high scores, etc.)
 */

const axios = require('axios');

class WebhookService {
  /**
   * Send a webhook notification
   * @param {string} webhookUrl - Destination webhook URL
   * @param {object} payload - Data to send
   * @param {object} options - Additional options
   * @returns {Promise<object>} Response data
   */
  static async send(webhookUrl, payload, options = {}) {
    const {
      method = 'POST',
      headers = {},
      timeout = 10000,
      retries = 2
    } = options;

    const config = {
      method,
      url: webhookUrl,
      data: payload,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'BuyerSense-Webhook/1.0',
        ...headers
      },
      timeout
    };

    let lastError;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const response = await axios(config);
        return {
          success: true,
          status: response.status,
          data: response.data,
          attempt: attempt + 1
        };
      } catch (error) {
        lastError = error;
        
        // Don't retry on client errors (4xx)
        if (error.response?.status >= 400 && error.response?.status < 500) {
          break;
        }

        // Wait before retry (exponential backoff)
        if (attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }
      }
    }

    throw new Error(`Webhook failed after ${retries + 1} attempts: ${lastError.message}`);
  }

  /**
   * Notify about a new high-intent lead
   * @param {string} webhookUrl - Destination webhook URL
   * @param {object} lead - Lead data
   * @returns {Promise<object>} Response
   */
  static async notifyNewLead(webhookUrl, lead) {
    const payload = {
      event: 'lead.created',
      timestamp: new Date().toISOString(),
      data: {
        id: lead._id || lead.id,
        company: lead.company?.name,
        domain: lead.company?.domain,
        score: lead.score,
        classification: lead.classification,
        source: lead.source,
        socialSignal: lead.socialSignal ? {
          platform: lead.socialSignal.platform,
          content: lead.socialSignal.content,
          intentScore: lead.socialSignal.intentScore,
          url: lead.socialSignal.url
        } : null,
        tags: lead.tags,
        createdAt: lead.createdAt
      }
    };

    return this.send(webhookUrl, payload);
  }

  /**
   * Notify about multiple high-intent signals
   * @param {string} webhookUrl - Destination webhook URL
   * @param {Array} signals - Array of social signals
   * @param {object} metadata - Additional context
   * @returns {Promise<object>} Response
   */
  static async notifyHighIntentSignals(webhookUrl, signals, metadata = {}) {
    const payload = {
      event: 'signals.high_intent',
      timestamp: new Date().toISOString(),
      count: signals.length,
      metadata,
      data: signals.map(s => ({
        platform: s.platform,
        content: s.content?.substring(0, 200), // Truncate long content
        intentScore: s.intentScore,
        author: s.author?.username || s.author?.name || s.author?.id,
        url: s.url,
        signals: s.signals
      }))
    };

    return this.send(webhookUrl, payload);
  }

  /**
   * Notify about lead score update
   * @param {string} webhookUrl - Destination webhook URL
   * @param {object} lead - Updated lead
   * @param {number} oldScore - Previous score
   * @returns {Promise<object>} Response
   */
  static async notifyScoreUpdate(webhookUrl, lead, oldScore) {
    const payload = {
      event: 'lead.score_updated',
      timestamp: new Date().toISOString(),
      data: {
        id: lead._id || lead.id,
        company: lead.company?.name,
        oldScore,
        newScore: lead.score,
        scoreDelta: lead.score - oldScore,
        oldClassification: this.classifyScore(oldScore),
        newClassification: lead.classification
      }
    };

    return this.send(webhookUrl, payload);
  }

  /**
   * Notify about bulk lead import
   * @param {string} webhookUrl - Destination webhook URL
   * @param {object} importResult - Import results
   * @returns {Promise<object>} Response
   */
  static async notifyBulkImport(webhookUrl, importResult) {
    const payload = {
      event: 'leads.bulk_import',
      timestamp: new Date().toISOString(),
      data: {
        total: importResult.total,
        created: importResult.created,
        updated: importResult.updated,
        failed: importResult.failed,
        errors: importResult.errors?.slice(0, 10) // Max 10 error examples
      }
    };

    return this.send(webhookUrl, payload);
  }

  /**
   * Notify about enrichment completion
   * @param {string} webhookUrl - Destination webhook URL
   * @param {object} enrichmentResult - Enrichment results
   * @returns {Promise<object>} Response
   */
  static async notifyEnrichmentComplete(webhookUrl, enrichmentResult) {
    const payload = {
      event: 'enrichment.complete',
      timestamp: new Date().toISOString(),
      data: {
        signalsScanned: enrichmentResult.signalsScanned,
        leadsCreated: enrichmentResult.leadsCreated,
        leadsUpdated: enrichmentResult.leadsUpdated,
        platforms: enrichmentResult.platforms,
        topLeads: enrichmentResult.topLeads?.map(lead => ({
          company: lead.company?.name,
          score: lead.score,
          classification: lead.classification
        }))
      }
    };

    return this.send(webhookUrl, payload);
  }

  /**
   * Send a test webhook to verify configuration
   * @param {string} webhookUrl - Destination webhook URL
   * @returns {Promise<object>} Response
   */
  static async sendTest(webhookUrl) {
    const payload = {
      event: 'webhook.test',
      timestamp: new Date().toISOString(),
      message: 'This is a test webhook from BuyerSense',
      data: {
        service: 'BuyerSense Webhook Service',
        version: '1.0',
        status: 'operational'
      }
    };

    return this.send(webhookUrl, payload);
  }

  /**
   * Verify webhook signature (for incoming webhooks)
   * @param {string} payload - Raw payload string
   * @param {string} signature - Signature from header
   * @param {string} secret - Webhook secret
   * @returns {boolean} Valid or not
   */
  static verifySignature(payload, signature, secret) {
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  /**
   * Classify score (internal helper)
   */
  static classifyScore(score) {
    if (score >= 80) return 'hot';
    if (score >= 50) return 'warm';
    return 'cold';
  }

  /**
   * Batch send webhooks to multiple URLs
   * @param {Array<string>} webhookUrls - Array of webhook URLs
   * @param {object} payload - Data to send
   * @param {object} options - Additional options
   * @returns {Promise<Array>} Array of results
   */
  static async sendBatch(webhookUrls, payload, options = {}) {
    const results = await Promise.allSettled(
      webhookUrls.map(url => this.send(url, payload, options))
    );

    return results.map((result, index) => ({
      url: webhookUrls[index],
      success: result.status === 'fulfilled',
      ...result.status === 'fulfilled' 
        ? { response: result.value }
        : { error: result.reason.message }
    }));
  }

  /**
   * Slack-compatible webhook
   * @param {string} slackWebhookUrl - Slack incoming webhook URL
   * @param {object} data - Lead or signal data
   * @param {string} type - Type of notification
   * @returns {Promise<object>} Response
   */
  static async sendToSlack(slackWebhookUrl, data, type = 'lead.created') {
    let text, color, fields;

    if (type === 'lead.created') {
      color = data.classification === 'hot' ? '#ff0000' : 
              data.classification === 'warm' ? '#ffa500' : '#808080';
      
      text = `🎯 New ${data.classification.toUpperCase()} Lead Detected!`;
      fields = [
        { title: 'Company', value: data.company?.name || 'Unknown', short: true },
        { title: 'Score', value: `${data.score}/100`, short: true },
        { title: 'Source', value: data.source || 'Unknown', short: true },
        { title: 'Classification', value: data.classification.toUpperCase(), short: true }
      ];

      if (data.company?.domain) {
        fields.push({ title: 'Website', value: data.company.domain, short: false });
      }

      if (data.socialSignal) {
        fields.push({
          title: 'Signal',
          value: `${data.socialSignal.content?.substring(0, 150)}...`,
          short: false
        });
        fields.push({
          title: 'Platform',
          value: data.socialSignal.platform,
          short: true
        });
      }
    } else if (type === 'signals.high_intent') {
      color = '#0066cc';
      text = `🔍 Found ${data.count} High-Intent Buyer Signals!`;
      fields = data.data.slice(0, 5).map((signal, i) => ({
        title: `Signal ${i + 1} - ${signal.platform} (Score: ${signal.intentScore})`,
        value: signal.content?.substring(0, 100) + '...',
        short: false
      }));
    }

    const payload = {
      text,
      attachments: [{
        color,
        fields,
        footer: 'BuyerSense',
        ts: Math.floor(Date.now() / 1000)
      }]
    };

    return this.send(slackWebhookUrl, payload);
  }

  /**
   * Discord-compatible webhook
   * @param {string} discordWebhookUrl - Discord webhook URL
   * @param {object} data - Lead or signal data
   * @param {string} type - Type of notification
   * @returns {Promise<object>} Response
   */
  static async sendToDiscord(discordWebhookUrl, data, type = 'lead.created') {
    let embeds;

    if (type === 'lead.created') {
      const color = data.classification === 'hot' ? 0xff0000 : 
                    data.classification === 'warm' ? 0xffa500 : 0x808080;

      embeds = [{
        title: `🎯 New ${data.classification.toUpperCase()} Lead`,
        color,
        fields: [
          { name: 'Company', value: data.company?.name || 'Unknown', inline: true },
          { name: 'Score', value: `${data.score}/100`, inline: true },
          { name: 'Source', value: data.source || 'Unknown', inline: true }
        ],
        footer: { text: 'BuyerSense' },
        timestamp: new Date().toISOString()
      }];

      if (data.socialSignal) {
        embeds[0].description = data.socialSignal.content?.substring(0, 200);
        if (data.socialSignal.url) {
          embeds[0].url = data.socialSignal.url;
        }
      }
    } else if (type === 'signals.high_intent') {
      embeds = [{
        title: `🔍 Found ${data.count} High-Intent Signals`,
        color: 0x0066cc,
        description: data.data.slice(0, 3).map((s, i) => 
          `**${i + 1}. ${s.platform}** (Score: ${s.intentScore})\n${s.content?.substring(0, 100)}...`
        ).join('\n\n'),
        footer: { text: 'BuyerSense' },
        timestamp: new Date().toISOString()
      }];
    }

    const payload = { embeds };
    return this.send(discordWebhookUrl, payload);
  }
}

module.exports = WebhookService;
