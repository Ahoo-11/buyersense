import { useEffect, useRef, useState } from 'react';
import io from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

/**
 * Custom hook for WebSocket connection
 * @param {string} userId - User ID for authentication
 * @param {Object} options - Configuration options
 * @returns {Object} WebSocket utilities
 */
export const useWebSocket = (userId, options = {}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const socketRef = useRef(null);
  const listenersRef = useRef({});

  useEffect(() => {
    // Don't connect if no userId or disabled
    if (!userId || options.disabled) {
      return;
    }

    // Initialize socket connection
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      ...options.socketOptions
    });

    socketRef.current = socket;

    // Connection handlers
    socket.on('connect', () => {
      console.log('🔌 WebSocket connected:', socket.id);
      setIsConnected(true);
      
      // Authenticate
      socket.emit('authenticate', { userId });
    });

    socket.on('authenticated', (data) => {
      console.log('✅ WebSocket authenticated:', data);
      if (options.onAuthenticated) {
        options.onAuthenticated(data);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log('🔌 WebSocket disconnected:', reason);
      setIsConnected(false);
      if (options.onDisconnect) {
        options.onDisconnect(reason);
      }
    });

    socket.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error:', error);
      if (options.onError) {
        options.onError(error);
      }
    });

    // Pong handler for heartbeat
    socket.on('pong', (data) => {
      // Latency monitoring (optional)
      if (options.onPong) {
        options.onPong(data);
      }
    });

    // Generic message handler
    socket.onAny((event, data) => {
      console.log(`📨 WebSocket event: ${event}`, data);
      setLastMessage({ event, data, timestamp: Date.now() });

      // Call registered listeners
      if (listenersRef.current[event]) {
        listenersRef.current[event].forEach(callback => {
          try {
            callback(data);
          } catch (error) {
            console.error(`Error in listener for ${event}:`, error);
          }
        });
      }
    });

    // Cleanup on unmount
    return () => {
      console.log('🔌 WebSocket disconnecting...');
      socket.disconnect();
    };
  }, [userId, options.disabled]);

  /**
   * Subscribe to a specific event
   * @param {string} event - Event name
   * @param {Function} callback - Event handler
   */
  const on = (event, callback) => {
    if (!listenersRef.current[event]) {
      listenersRef.current[event] = [];
    }
    listenersRef.current[event].push(callback);

    // Return unsubscribe function
    return () => {
      listenersRef.current[event] = listenersRef.current[event].filter(
        cb => cb !== callback
      );
    };
  };

  /**
   * Emit an event to the server
   * @param {string} event - Event name
   * @param {*} data - Event data
   */
  const emit = (event, data) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit(event, data);
    } else {
      console.warn('⚠️ WebSocket not connected, cannot emit:', event);
    }
  };

  /**
   * Join a room
   * @param {string} room - Room name
   */
  const joinRoom = (room) => {
    emit('join_room', room);
  };

  /**
   * Leave a room
   * @param {string} room - Room name
   */
  const leaveRoom = (room) => {
    emit('leave_room', room);
  };

  /**
   * Send heartbeat ping
   */
  const ping = () => {
    emit('ping');
  };

  return {
    isConnected,
    lastMessage,
    on,
    emit,
    joinRoom,
    leaveRoom,
    ping,
    socket: socketRef.current
  };
};

export default useWebSocket;
