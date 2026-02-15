/**
 * Metrics Tracking Service
 * Tracks real-time application metrics for monitoring and analytics
 */

class MetricsTracker {
  constructor() {
    this.metrics = {
      requests: {
        total: 0,
        success: 0,
        errors: 0,
        by_endpoint: {}
      },
      leads: {
        created: 0,
        scored: 0,
        enriched: 0,
        converted: 0
      },
      social: {
        signals_detected: 0,
        high_intent: 0,
        platforms: {
          reddit: 0,
          twitter: 0,
          discord: 0
        }
      },
      webhooks: {
        sent: 0,
        success: 0,
        failed: 0,
        retries: 0
      },
      performance: {
        avg_response_time: 0,
        response_times: []
      },
      websockets: {
        connections: 0,
        active_connections: 0,
        messages_sent: 0
      }
    };

    // Reset counters periodically
    this.resetInterval = setInterval(() => {
      this.rotateMetrics();
    }, 3600000); // Every hour
  }

  /**
   * Track HTTP request
   */
  trackRequest(endpoint, duration, success = true) {
    this.metrics.requests.total++;
    
    if (success) {
      this.metrics.requests.success++;
    } else {
      this.metrics.requests.errors++;
    }

    // Track by endpoint
    if (!this.metrics.requests.by_endpoint[endpoint]) {
      this.metrics.requests.by_endpoint[endpoint] = {
        count: 0,
        avg_duration: 0,
        durations: []
      };
    }

    const endpointMetrics = this.metrics.requests.by_endpoint[endpoint];
    endpointMetrics.count++;
    endpointMetrics.durations.push(duration);
    
    // Keep only last 100 durations for memory efficiency
    if (endpointMetrics.durations.length > 100) {
      endpointMetrics.durations.shift();
    }

    endpointMetrics.avg_duration = 
      endpointMetrics.durations.reduce((a, b) => a + b, 0) / 
      endpointMetrics.durations.length;

    // Track overall performance
    this.trackPerformance(duration);
  }

  /**
   * Track performance metrics
   */
  trackPerformance(duration) {
    this.metrics.performance.response_times.push(duration);
    
    // Keep only last 1000 response times
    if (this.metrics.performance.response_times.length > 1000) {
      this.metrics.performance.response_times.shift();
    }

    this.metrics.performance.avg_response_time = 
      this.metrics.performance.response_times.reduce((a, b) => a + b, 0) / 
      this.metrics.performance.response_times.length;
  }

  /**
   * Track lead creation
   */
  trackLeadCreated() {
    this.metrics.leads.created++;
  }

  /**
   * Track lead scoring
   */
  trackLeadScored() {
    this.metrics.leads.scored++;
  }

  /**
   * Track lead enrichment
   */
  trackLeadEnriched() {
    this.metrics.leads.enriched++;
  }

  /**
   * Track lead conversion
   */
  trackLeadConverted() {
    this.metrics.leads.converted++;
  }

  /**
   * Track social signal
   */
  trackSocialSignal(platform, intentScore) {
    this.metrics.social.signals_detected++;
    
    if (intentScore >= 70) {
      this.metrics.social.high_intent++;
    }

    if (this.metrics.social.platforms[platform] !== undefined) {
      this.metrics.social.platforms[platform]++;
    }
  }

  /**
   * Track webhook delivery
   */
  trackWebhook(success = true, retry = false) {
    this.metrics.webhooks.sent++;
    
    if (success) {
      this.metrics.webhooks.success++;
    } else {
      this.metrics.webhooks.failed++;
    }

    if (retry) {
      this.metrics.webhooks.retries++;
    }
  }

  /**
   * Track WebSocket connection
   */
  trackWebSocketConnection(connected = true) {
    if (connected) {
      this.metrics.websockets.connections++;
      this.metrics.websockets.active_connections++;
    } else {
      this.metrics.websockets.active_connections--;
      if (this.metrics.websockets.active_connections < 0) {
        this.metrics.websockets.active_connections = 0;
      }
    }
  }

  /**
   * Track WebSocket message
   */
  trackWebSocketMessage() {
    this.metrics.websockets.messages_sent++;
  }

  /**
   * Get current metrics
   */
  getMetrics() {
    return {
      ...this.metrics,
      performance: {
        ...this.metrics.performance,
        p50: this.getPercentile(50),
        p95: this.getPercentile(95),
        p99: this.getPercentile(99)
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get metrics summary
   */
  getSummary() {
    const total = this.metrics.requests.total;
    const errorRate = total > 0 
      ? ((this.metrics.requests.errors / total) * 100).toFixed(2) 
      : 0;

    return {
      requests: {
        total: this.metrics.requests.total,
        error_rate: errorRate + '%',
        avg_response_time: Math.round(this.metrics.performance.avg_response_time) + 'ms'
      },
      leads: {
        created: this.metrics.leads.created,
        conversion_rate: this.calculateConversionRate()
      },
      social: {
        total_signals: this.metrics.social.signals_detected,
        high_intent: this.metrics.social.high_intent,
        intent_rate: this.calculateIntentRate()
      },
      webhooks: {
        success_rate: this.calculateWebhookSuccessRate(),
        total_sent: this.metrics.webhooks.sent
      },
      websockets: {
        active_connections: this.metrics.websockets.active_connections,
        total_connections: this.metrics.websockets.connections
      },
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Calculate percentile from response times
   */
  getPercentile(percentile) {
    const times = [...this.metrics.performance.response_times].sort((a, b) => a - b);
    if (times.length === 0) return 0;
    
    const index = Math.ceil((percentile / 100) * times.length) - 1;
    return Math.round(times[index] || 0);
  }

  /**
   * Calculate conversion rate
   */
  calculateConversionRate() {
    const created = this.metrics.leads.created;
    const converted = this.metrics.leads.converted;
    
    if (created === 0) return '0%';
    return ((converted / created) * 100).toFixed(2) + '%';
  }

  /**
   * Calculate intent rate
   */
  calculateIntentRate() {
    const total = this.metrics.social.signals_detected;
    const highIntent = this.metrics.social.high_intent;
    
    if (total === 0) return '0%';
    return ((highIntent / total) * 100).toFixed(2) + '%';
  }

  /**
   * Calculate webhook success rate
   */
  calculateWebhookSuccessRate() {
    const sent = this.metrics.webhooks.sent;
    const success = this.metrics.webhooks.success;
    
    if (sent === 0) return '100%';
    return ((success / sent) * 100).toFixed(2) + '%';
  }

  /**
   * Rotate metrics (archive and reset)
   */
  rotateMetrics() {
    // Could save metrics to database here before resetting
    console.log('Rotating metrics:', this.getSummary());
    
    // Reset counters but keep active connections
    const activeConnections = this.metrics.websockets.active_connections;
    
    this.metrics = {
      requests: {
        total: 0,
        success: 0,
        errors: 0,
        by_endpoint: {}
      },
      leads: {
        created: 0,
        scored: 0,
        enriched: 0,
        converted: 0
      },
      social: {
        signals_detected: 0,
        high_intent: 0,
        platforms: {
          reddit: 0,
          twitter: 0,
          discord: 0
        }
      },
      webhooks: {
        sent: 0,
        success: 0,
        failed: 0,
        retries: 0
      },
      performance: {
        avg_response_time: 0,
        response_times: []
      },
      websockets: {
        connections: 0,
        active_connections: activeConnections,
        messages_sent: 0
      }
    };
  }

  /**
   * Cleanup on shutdown
   */
  cleanup() {
    if (this.resetInterval) {
      clearInterval(this.resetInterval);
    }
  }
}

// Singleton instance
const metricsTracker = new MetricsTracker();

module.exports = metricsTracker;
