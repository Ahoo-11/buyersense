import React, { useState } from 'react';
import { useWebSocket, useWebSocketEvent } from '../hooks/useWebSocket';
import './NotificationBell.css';

const NotificationBell = ({ token }) => {
  const { isConnected, notifications, clearNotifications } = useWebSocket(token);
  const [showDropdown, setShowDropdown] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Listen for new leads
  useWebSocketEvent('lead.created', (data) => {
    setUnreadCount(prev => prev + 1);
    showToast(`New lead: ${data.name}`, 'success');
  }, []);

  // Listen for high intent signals
  useWebSocketEvent('signals.high_intent', (data) => {
    setUnreadCount(prev => prev + 1);
    showToast(`High intent signal detected!`, 'warning');
  }, []);

  // Listen for score updates
  useWebSocketEvent('lead.score_updated', (data) => {
    if (data.newScore > 80) {
      setUnreadCount(prev => prev + 1);
      showToast(`Lead score increased to ${data.newScore}`, 'info');
    }
  }, []);

  const showToast = (message, type) => {
    // You can integrate with a toast library like react-toastify
    console.log(`[${type.toUpperCase()}]`, message);
  };

  const handleClearAll = () => {
    clearNotifications();
    setUnreadCount(0);
  };

  const formatTimestamp = (date) => {
    const now = new Date();
    const diff = Math.floor((now - date) / 1000); // seconds

    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <div className="notification-bell">
      <button 
        className="bell-button"
        onClick={() => setShowDropdown(!showDropdown)}
        title="Notifications"
      >
        <span className="bell-icon">🔔</span>
        {unreadCount > 0 && (
          <span className="unread-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
        <span className={`connection-indicator ${isConnected ? 'connected' : 'disconnected'}`}></span>
      </button>

      {showDropdown && (
        <div className="notification-dropdown">
          <div className="dropdown-header">
            <h3>Notifications</h3>
            {notifications.length > 0 && (
              <button onClick={handleClearAll} className="clear-all-btn">
                Clear all
              </button>
            )}
          </div>

          <div className="notification-list">
            {notifications.length === 0 ? (
              <div className="empty-state">
                <p>No notifications yet</p>
                <small>You'll see real-time updates here</small>
              </div>
            ) : (
              notifications.map(notif => (
                <div key={notif.id} className={`notification-item ${notif.type}`}>
                  <div className="notif-icon">
                    {notif.type === 'lead.created' && '👤'}
                    {notif.type === 'signals.high_intent' && '🔥'}
                    {notif.type === 'lead.score_updated' && '📈'}
                    {notif.type === 'alert' && '⚠️'}
                  </div>
                  <div className="notif-content">
                    <p className="notif-message">{notif.message || JSON.stringify(notif.data)}</p>
                    <small className="notif-time">{formatTimestamp(notif.timestamp)}</small>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="dropdown-footer">
            <small className={`ws-status ${isConnected ? 'connected' : 'disconnected'}`}>
              {isConnected ? '✓ Connected' : '✗ Disconnected'}
            </small>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
