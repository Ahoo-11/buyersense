/**
 * Logging Service
 * Structured logging for production environments
 */

const fs = require('fs');
const path = require('path');

class Logger {
  constructor() {
    this.logDir = path.join(__dirname, '../../logs');
    this.ensureLogDirectory();
    this.levels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3
    };
    this.currentLevel = process.env.LOG_LEVEL || 'info';
  }

  /**
   * Ensure log directory exists
   */
  ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      try {
        fs.mkdirSync(this.logDir, { recursive: true });
      } catch (error) {
        console.error('Failed to create log directory:', error);
      }
    }
  }

  /**
   * Format log entry
   */
  formatLog(level, message, meta = {}) {
    return JSON.stringify({
      timestamp: new Date().toISOString(),
      level: level.toUpperCase(),
      message,
      ...meta,
      pid: process.pid,
      environment: process.env.NODE_ENV || 'development'
    });
  }

  /**
   * Write log to file
   */
  writeToFile(level, logEntry) {
    const logFile = path.join(
      this.logDir,
      `${level}-${new Date().toISOString().split('T')[0]}.log`
    );

    try {
      fs.appendFileSync(logFile, logEntry + '\n');
    } catch (error) {
      console.error('Failed to write log:', error);
    }
  }

  /**
   * Check if level should be logged
   */
  shouldLog(level) {
    return this.levels[level] <= this.levels[this.currentLevel];
  }

  /**
   * Log error
   */
  error(message, meta = {}) {
    if (!this.shouldLog('error')) return;

    const logEntry = this.formatLog('error', message, meta);
    console.error(logEntry);
    
    if (process.env.NODE_ENV === 'production') {
      this.writeToFile('error', logEntry);
    }
  }

  /**
   * Log warning
   */
  warn(message, meta = {}) {
    if (!this.shouldLog('warn')) return;

    const logEntry = this.formatLog('warn', message, meta);
    console.warn(logEntry);
    
    if (process.env.NODE_ENV === 'production') {
      this.writeToFile('warn', logEntry);
    }
  }

  /**
   * Log info
   */
  info(message, meta = {}) {
    if (!this.shouldLog('info')) return;

    const logEntry = this.formatLog('info', message, meta);
    console.log(logEntry);
    
    if (process.env.NODE_ENV === 'production') {
      this.writeToFile('info', logEntry);
    }
  }

  /**
   * Log debug
   */
  debug(message, meta = {}) {
    if (!this.shouldLog('debug')) return;

    const logEntry = this.formatLog('debug', message, meta);
    console.debug(logEntry);
  }

  /**
   * Log request
   */
  logRequest(req, duration) {
    this.info('HTTP Request', {
      method: req.method,
      path: req.path,
      duration: `${duration}ms`,
      status: req.res?.statusCode,
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
  }

  /**
   * Log error with stack trace
   */
  logError(error, context = {}) {
    this.error(error.message, {
      ...context,
      stack: error.stack,
      name: error.name
    });
  }
}

// Singleton instance
const logger = new Logger();

module.exports = logger;
