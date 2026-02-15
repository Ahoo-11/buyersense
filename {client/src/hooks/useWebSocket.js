import { useEffect, useState, useCallback } from 'react';
import wsService from '../services/websocket';

/**
 * React hook for WebSocket real-time notifications
 * @param {string} token - JWT authentication token
 * @returns {Object} WebSocket state and utilities
 */
export const useWebSocket = (token) => {
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!token) return;

    // Connect to WebSocket
    wsService.connect(token);

    // Set up event listeners
    const unsubscribeConnected = wsService.on('connected', () => {
      setIsConnected(true);
    });

    const unsubscribeDisconnected = wsService.on('disconnected', () => {
      setIsConnected(false);
    });

    // Clean up on unmount
    return () => {
      unsubscribeConnected();
      unsubscribeDisconnected();
      wsService.disconnect();
    };
  }, [token]);

  const addNotification = useCallback((notification) => {
    setNotifications(prev => [{
      id: Date.now(),
      timestamp: new Date(),
      ...notification
    }, ...prev].slice(0, 50)); // Keep last 50 notifications
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const subscribe = useCallback((event, callback) => {
    return wsService.on(event, callback);
  }, []);

  return {
    isConnected,
    notifications,
    addNotification,
    clearNotifications,
    subscribe
  };
};

/**
 * Hook for specific WebSocket events
 * @param {string} event - Event name to listen for
 * @param {Function} callback - Callback when event is received
 * @param {Array} deps - Dependencies for the callback
 */
export const useWebSocketEvent = (event, callback, deps = []) => {
  useEffect(() => {
    const unsubscribe = wsService.on(event, callback);
    return unsubscribe;
  }, [event, ...deps]);
};

export default useWebSocket;
