import React, { useState, useEffect } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import './RealtimeNotifications.css';

/**
 * Real-time notifications component
 * Displays toast notifications for WebSocket events
 */
const RealtimeNotifications = ({ userId, onNewLead, onScoreUpdate, onHighIntentSignals }) => {
  const [notifications, setNotifications] = useState([]);
  const { isConnected, on } = useWebSocket(userId, {
    onAuthenticated: (data) => {
      console.log('✅ Notifications connected:', data);
      addNotification('success', 'Real-time updates connected');
    },
    onDisconnect: (reason) => {
      console.log('❌ Notifications disconnected:', reason);
      addNotification('warning', 'Real-time updates disconnected');
    }
  });

  const addNotification = (type, message, data = null) => {
    const id = Date.now() + Math.random();
    setNotifications(prev => [
      ...prev,
      { id, type, message, data, timestamp: Date.now() }
    ]);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      removeNotification(id);
    }, 5000);
  };

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  useEffect(() => {
    // Subscribe to lead created events
    const unsubLead = on('lead:created', (data) => {
      console.log('🎯 New lead:', data);
      addNotification('success', `New ${data.classification} lead: ${data.company}`, data);
      if (onNewLead) onNewLead(data);
    });

    // Subscribe to score updates
    const unsubScore = on('lead:score_updated', (data) => {
      console.log('📈 Score updated:', data);
      const change = data.score > data.oldScore ? '↗️' : '↘️';
      addNotification('info', `${change} ${data.company}: ${data.oldScore} → ${data.score}`, data);
      if (onScoreUpdate) onScoreUpdate(data);
    });

    // Subscribe to high-intent signals
    const unsubSignals = on('signals:high_intent', (data) => {
      console.log('🔥 High-intent signals:', data);
      addNotification('warning', `${data.count} high-intent signals detected!`, data);
      if (onHighIntentSignals) onHighIntentSignals(data);
    });

    // Subscribe to enrichment complete
    const unsubEnrich = on('enrichment:complete', (data) => {
      console.log('✨ Enrichment complete:', data);
      addNotification('success', `Lead enrichment completed`, data);
    });

    // Subscribe to analytics updates
    const unsubAnalytics = on('analytics:updated', (data) => {
      console.log('📊 Analytics updated:', data);
      // Don't show notification for analytics (silent update)
    });

    // Cleanup
    return () => {
      unsubLead();
      unsubScore();
      unsubSignals();
      unsubEnrich();
      unsubAnalytics();
    };
  }, [on, onNewLead, onScoreUpdate, onHighIntentSignals]);

  return (
    <div className="realtime-notifications">
      {/* Connection status indicator */}
      <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
        <span className="status-dot"></span>
        <span className="status-text">
          {isConnected ? 'Live' : 'Offline'}
        </span>
      </div>

      {/* Notification toasts */}
      <div className="notifications-container">
        {notifications.map(notif => (
          <div 
            key={notif.id} 
            className={`notification notification-${notif.type}`}
            onClick={() => removeNotification(notif.id)}
          >
            <div className="notification-icon">
              {notif.type === 'success' && '✅'}
              {notif.type === 'warning' && '⚠️'}
              {notif.type === 'info' && 'ℹ️'}
              {notif.type === 'error' && '❌'}
            </div>
            <div className="notification-content">
              <div className="notification-message">{notif.message}</div>
              {notif.data && (
                <div className="notification-meta">
                  {new Date(notif.timestamp).toLocaleTimeString()}
                </div>
              )}
            </div>
            <button 
              className="notification-close"
              onClick={(e) => {
                e.stopPropagation();
                removeNotification(notif.id);
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RealtimeNotifications;
