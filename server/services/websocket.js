/**
 * WebSocket Service
 * Real-time communication for dashboard updates
 */

const { Server } = require('socket.io');

class WebSocketService {
  constructor() {
    this.io = null;
    this.clients = new Map(); // userId -> Set of socket IDs
  }

  /**
   * Initialize WebSocket server
   * @param {http.Server} httpServer - HTTP server instance
   */
  initialize(httpServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        methods: ['GET', 'POST'],
        credentials: true
      },
      pingTimeout: 60000,
      pingInterval: 25000
    });

    this.setupEventHandlers();
    console.log('✅ WebSocket server initialized');
  }

  /**
   * Setup socket event handlers
   */
  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`🔌 Client connected: ${socket.id}`);

      // Authenticate user
      socket.on('authenticate', (data) => {
        const { userId } = data;
        if (userId) {
          // Store mapping
          if (!this.clients.has(userId)) {
            this.clients.set(userId, new Set());
          }
          this.clients.get(userId).add(socket.id);
          socket.userId = userId;
          
          socket.emit('authenticated', { success: true, socketId: socket.id });
          console.log(`✅ User authenticated: ${userId} (${socket.id})`);
        }
      });

      // Join rooms
      socket.on('join_room', (room) => {
        socket.join(room);
        console.log(`📍 Socket ${socket.id} joined room: ${room}`);
      });

      // Leave rooms
      socket.on('leave_room', (room) => {
        socket.leave(room);
        console.log(`📤 Socket ${socket.id} left room: ${room}`);
      });

      // Disconnect
      socket.on('disconnect', () => {
        console.log(`🔌 Client disconnected: ${socket.id}`);
        
        // Remove from clients map
        if (socket.userId && this.clients.has(socket.userId)) {
          const userSockets = this.clients.get(socket.userId);
          userSockets.delete(socket.id);
          if (userSockets.size === 0) {
            this.clients.delete(socket.userId);
          }
        }
      });

      // Heartbeat
      socket.on('ping', () => {
        socket.emit('pong', { timestamp: Date.now() });
      });
    });
  }

  /**
   * Broadcast event to all connected clients
   * @param {string} event - Event name
   * @param {*} data - Event data
   */
  broadcast(event, data) {
    if (!this.io) {
      console.warn('⚠️ WebSocket not initialized');
      return;
    }
    
    this.io.emit(event, data);
    console.log(`📢 Broadcast: ${event}`, data);
  }

  /**
   * Send event to specific user
   * @param {string} userId - User ID
   * @param {string} event - Event name
   * @param {*} data - Event data
   */
  sendToUser(userId, event, data) {
    if (!this.io || !this.clients.has(userId)) {
      console.warn(`⚠️ User ${userId} not connected`);
      return;
    }

    const socketIds = this.clients.get(userId);
    socketIds.forEach(socketId => {
      this.io.to(socketId).emit(event, data);
    });
    
    console.log(`📤 Sent to user ${userId}: ${event}`, data);
  }

  /**
   * Send event to specific room
   * @param {string} room - Room name
   * @param {string} event - Event name
   * @param {*} data - Event data
   */
  sendToRoom(room, event, data) {
    if (!this.io) {
      console.warn('⚠️ WebSocket not initialized');
      return;
    }

    this.io.to(room).emit(event, data);
    console.log(`📤 Sent to room ${room}: ${event}`, data);
  }

  /**
   * Notify new lead created
   * @param {Object} lead - Lead object
   * @param {string} userId - User ID (optional)
   */
  notifyNewLead(lead, userId = null) {
    const data = {
      id: lead._id || lead.id,
      company: lead.company,
      score: lead.score,
      classification: lead.classification,
      source: lead.source,
      createdAt: lead.createdAt,
      timestamp: Date.now()
    };

    if (userId) {
      this.sendToUser(userId, 'lead:created', data);
    } else {
      this.broadcast('lead:created', data);
    }
  }

  /**
   * Notify lead score updated
   * @param {Object} lead - Lead object
   * @param {number} oldScore - Previous score
   * @param {string} userId - User ID (optional)
   */
  notifyScoreUpdate(lead, oldScore, userId = null) {
    const data = {
      id: lead._id || lead.id,
      company: lead.company,
      score: lead.score,
      oldScore,
      classification: lead.classification,
      timestamp: Date.now()
    };

    if (userId) {
      this.sendToUser(userId, 'lead:score_updated', data);
    } else {
      this.broadcast('lead:score_updated', data);
    }
  }

  /**
   * Notify high-intent social signals detected
   * @param {Array} signals - Array of social signals
   * @param {string} userId - User ID (optional)
   */
  notifyHighIntentSignals(signals, userId = null) {
    const data = {
      count: signals.length,
      signals: signals.slice(0, 5).map(s => ({
        platform: s.platform,
        content: s.content?.substring(0, 200),
        intentScore: s.intentScore,
        author: s.author,
        url: s.url
      })),
      timestamp: Date.now()
    };

    if (userId) {
      this.sendToUser(userId, 'signals:high_intent', data);
    } else {
      this.broadcast('signals:high_intent', data);
    }
  }

  /**
   * Notify analytics update
   * @param {Object} analytics - Analytics data
   * @param {string} userId - User ID (optional)
   */
  notifyAnalyticsUpdate(analytics, userId = null) {
    const data = {
      ...analytics,
      timestamp: Date.now()
    };

    if (userId) {
      this.sendToUser(userId, 'analytics:updated', data);
    } else {
      this.broadcast('analytics:updated', data);
    }
  }

  /**
   * Notify enrichment completed
   * @param {Object} result - Enrichment result
   * @param {string} userId - User ID (optional)
   */
  notifyEnrichmentComplete(result, userId = null) {
    const data = {
      leadId: result.leadId,
      enrichedFields: result.enrichedFields,
      timestamp: Date.now()
    };

    if (userId) {
      this.sendToUser(userId, 'enrichment:complete', data);
    } else {
      this.broadcast('enrichment:complete', data);
    }
  }

  /**
   * Get connection statistics
   * @returns {Object} Connection stats
   */
  getStats() {
    if (!this.io) {
      return { connected: 0, users: 0 };
    }

    return {
      connected: this.io.sockets.sockets.size,
      users: this.clients.size,
      rooms: Array.from(this.io.sockets.adapter.rooms.keys())
        .filter(room => !this.io.sockets.sockets.has(room)) // Filter out socket IDs
    };
  }
}

// Singleton instance
const websocketService = new WebSocketService();

module.exports = websocketService;
