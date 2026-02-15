/**
 * WebSocket Service for Real-Time Dashboard Updates
 * 
 * Provides live notifications for:
 * - New lead creation
 * - Lead score updates
 * - Social signal detection
 * - Import/export completions
 * - System alerts
 */

const WebSocket = require('ws');
const jwt = require('jsonwebtoken');

class WebSocketService {
  constructor() {
    this.wss = null;
    this.clients = new Map(); // userId -> WebSocket connection
  }

  /**
   * Initialize WebSocket server
   * @param {http.Server} server - HTTP server instance
   */
  initialize(server) {
    this.wss = new WebSocket.Server({ server, path: '/ws' });

    this.wss.on('connection', (ws, req) => {
      this.handleConnection(ws, req);
    });

    console.log('✅ WebSocket server initialized on /ws');
  }

  /**
   * Handle new WebSocket connection
   */
  handleConnection(ws, req) {
    let userId = null;

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);

        // Authenticate connection
        if (data.type === 'auth' && data.token) {
          const decoded = jwt.verify(
            data.token,
            process.env.JWT_SECRET || 'your-secret-key'
          );
          userId = decoded.userId;
          this.clients.set(userId, ws);

          ws.send(JSON.stringify({
            type: 'auth_success',
            message: 'WebSocket authenticated'
          }));

          console.log(`✅ WebSocket authenticated for user: ${userId}`);
        }
      } catch (error) {
        console.error('WebSocket message error:', error.message);
        ws.send(JSON.stringify({
          type: 'error',
          message: 'Invalid message format'
        }));
      }
    });

    ws.on('close', () => {
      if (userId) {
        this.clients.delete(userId);
        console.log(`❌ WebSocket disconnected for user: ${userId}`);
      }
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error.message);
    });

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'WebSocket connection established. Please authenticate.'
    }));
  }

  /**
   * Send message to specific user
   * @param {string} userId - User ID
   * @param {object} data - Data to send
   */
  sendToUser(userId, data) {
    const ws = this.clients.get(userId);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
      return true;
    }
    return false;
  }

  /**
   * Broadcast message to all connected clients
   * @param {object} data - Data to broadcast
   */
  broadcast(data) {
    let sent = 0;
    this.clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(data));
        sent++;
      }
    });
    return sent;
  }

  /**
   * Notify user of new lead
   */
  notifyNewLead(userId, lead) {
    return this.sendToUser(userId, {
      type: 'lead.created',
      data: {
        id: lead._id,
        name: lead.name,
        company: lead.company,
        score: lead.score,
        classification: lead.classification,
        createdAt: lead.createdAt
      },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Notify user of lead score update
   */
  notifyScoreUpdate(userId, leadId, oldScore, newScore) {
    return this.sendToUser(userId, {
      type: 'lead.score_updated',
      data: {
        leadId,
        oldScore,
        newScore,
        change: newScore - oldScore
      },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Notify user of high-intent social signals
   */
  notifyHighIntentSignals(userId, signals) {
    return this.sendToUser(userId, {
      type: 'signals.high_intent',
      data: {
        count: signals.length,
        signals: signals.slice(0, 5), // Top 5
        totalScore: signals.reduce((sum, s) => sum + (s.intentScore || 0), 0)
      },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Notify user of import completion
   */
  notifyImportComplete(userId, stats) {
    return this.sendToUser(userId, {
      type: 'import.complete',
      data: {
        imported: stats.imported,
        duplicates: stats.duplicates,
        errors: stats.errors
      },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Notify user of export completion
   */
  notifyExportComplete(userId, filename, count) {
    return this.sendToUser(userId, {
      type: 'export.complete',
      data: {
        filename,
        count,
        downloadUrl: `/api/export/download/${filename}`
      },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Send system alert to user
   */
  sendAlert(userId, message, severity = 'info') {
    return this.sendToUser(userId, {
      type: 'alert',
      data: {
        message,
        severity // 'info', 'warning', 'error', 'success'
      },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Get connection stats
   */
  getStats() {
    return {
      totalConnections: this.clients.size,
      connectedUsers: Array.from(this.clients.keys())
    };
  }
}

// Singleton instance
const wsService = new WebSocketService();

module.exports = wsService;
