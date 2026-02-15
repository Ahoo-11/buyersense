/**
 * BuyerSense Health Monitor
 * Checks application health and reports status
 * Can be run as a cron job or CI/CD health check
 */

const https = require('https');
const http = require('http');

const CONFIG = {
  apiUrl: process.env.API_URL || 'http://localhost:5000',
  timeout: 10000, // 10 seconds
  criticalEndpoints: [
    '/api/health',
    '/api/auth/register', // Should return 400 without body, not crash
  ],
  slackWebhook: process.env.SLACK_WEBHOOK_URL, // Optional
  emailAlert: process.env.ALERT_EMAIL, // Optional
};

class HealthMonitor {
  constructor() {
    this.results = {
      timestamp: new Date().toISOString(),
      status: 'healthy',
      checks: [],
      errors: [],
    };
  }

  async checkEndpoint(path, method = 'GET') {
    return new Promise((resolve) => {
      const url = new URL(path, CONFIG.apiUrl);
      const lib = url.protocol === 'https:' ? https : http;
      
      const options = {
        method,
        timeout: CONFIG.timeout,
        headers: {
          'User-Agent': 'BuyerSense-HealthMonitor/1.0',
        },
      };

      const startTime = Date.now();
      
      const req = lib.request(url, options, (res) => {
        const duration = Date.now() - startTime;
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          const check = {
            endpoint: path,
            method,
            status: res.statusCode,
            duration: `${duration}ms`,
            healthy: res.statusCode >= 200 && res.statusCode < 500,
          };

          // Try to parse JSON response
          try {
            check.response = JSON.parse(data);
          } catch (e) {
            check.response = data.substring(0, 100);
          }

          this.results.checks.push(check);
          resolve(check);
        });
      });

      req.on('error', (error) => {
        const check = {
          endpoint: path,
          method,
          status: 'ERROR',
          duration: `${Date.now() - startTime}ms`,
          healthy: false,
          error: error.message,
        };
        this.results.checks.push(check);
        this.results.errors.push(`${path}: ${error.message}`);
        resolve(check);
      });

      req.on('timeout', () => {
        req.destroy();
        const check = {
          endpoint: path,
          method,
          status: 'TIMEOUT',
          duration: `${CONFIG.timeout}ms`,
          healthy: false,
          error: 'Request timeout',
        };
        this.results.checks.push(check);
        this.results.errors.push(`${path}: Request timeout`);
        resolve(check);
      });

      req.end();
    });
  }

  async checkDatabase() {
    // Health endpoint should return database status
    const result = await this.checkEndpoint('/api/health');
    
    if (result.response && result.response.database) {
      return {
        database: result.response.database,
        healthy: result.response.database === 'connected',
      };
    }
    
    return {
      database: 'unknown',
      healthy: false,
    };
  }

  async runAllChecks() {
    console.log('🏥 BuyerSense Health Monitor');
    console.log('================================');
    console.log(`Time: ${this.results.timestamp}`);
    console.log(`Target: ${CONFIG.apiUrl}\n`);

    // Check all critical endpoints
    for (const endpoint of CONFIG.criticalEndpoints) {
      await this.checkEndpoint(endpoint);
    }

    // Check database
    const dbCheck = await this.checkDatabase();
    this.results.checks.push({
      endpoint: 'Database',
      healthy: dbCheck.healthy,
      status: dbCheck.database,
    });

    // Determine overall health
    const unhealthyChecks = this.results.checks.filter(c => !c.healthy);
    if (unhealthyChecks.length > 0) {
      this.results.status = 'unhealthy';
    }

    // Display results
    this.displayResults();

    // Send alerts if unhealthy
    if (this.results.status === 'unhealthy') {
      await this.sendAlerts();
    }

    return this.results;
  }

  displayResults() {
    console.log('\n📊 Health Check Results:');
    console.log('================================\n');

    this.results.checks.forEach((check) => {
      const icon = check.healthy ? '✅' : '❌';
      console.log(`${icon} ${check.endpoint || check.method}`);
      console.log(`   Status: ${check.status}`);
      if (check.duration) console.log(`   Duration: ${check.duration}`);
      if (check.error) console.log(`   Error: ${check.error}`);
      console.log('');
    });

    console.log('================================');
    console.log(`Overall Status: ${this.results.status.toUpperCase()}`);
    
    if (this.results.errors.length > 0) {
      console.log(`\n⚠️  ${this.results.errors.length} Error(s) Detected:`);
      this.results.errors.forEach((err) => console.log(`   - ${err}`));
    }

    console.log('');
  }

  async sendAlerts() {
    console.log('🚨 Sending health alerts...\n');

    // Slack webhook (if configured)
    if (CONFIG.slackWebhook) {
      try {
        await this.sendSlackAlert();
        console.log('✅ Slack alert sent');
      } catch (error) {
        console.error('❌ Failed to send Slack alert:', error.message);
      }
    }

    // Email alert (placeholder - would need email service)
    if (CONFIG.emailAlert) {
      console.log(`📧 Email alert would be sent to: ${CONFIG.emailAlert}`);
      console.log('   (Email service not implemented in this script)');
    }
  }

  async sendSlackAlert() {
    return new Promise((resolve, reject) => {
      const payload = JSON.stringify({
        text: '🚨 BuyerSense Health Alert',
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: '🚨 BuyerSense Health Alert',
            },
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*Status:* ${this.results.status.toUpperCase()}`,
              },
              {
                type: 'mrkdwn',
                text: `*Time:* ${this.results.timestamp}`,
              },
              {
                type: 'mrkdwn',
                text: `*Errors:* ${this.results.errors.length}`,
              },
            ],
          },
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `*Error Details:*\n${this.results.errors.join('\n')}`,
            },
          },
        ],
      });

      const url = new URL(CONFIG.slackWebhook);
      const options = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': payload.length,
        },
      };

      const req = https.request(url, options, (res) => {
        if (res.statusCode === 200) {
          resolve();
        } else {
          reject(new Error(`Slack returned ${res.statusCode}`));
        }
      });

      req.on('error', reject);
      req.write(payload);
      req.end();
    });
  }
}

// Run health check if executed directly
if (require.main === module) {
  const monitor = new HealthMonitor();
  monitor.runAllChecks().then((results) => {
    // Exit with error code if unhealthy
    process.exit(results.status === 'healthy' ? 0 : 1);
  }).catch((error) => {
    console.error('❌ Health monitor crashed:', error);
    process.exit(1);
  });
}

module.exports = HealthMonitor;
