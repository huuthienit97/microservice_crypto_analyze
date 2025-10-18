import winston from 'winston';
import path from 'path';
import { config } from '../config';

// Create logs directory if it doesn't exist
const logDir = path.dirname(config.logging.file);

// Custom format for console output
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    return `${timestamp} [${level}]: ${message} ${Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''}`;
  })
);

// Custom format for file output
const fileFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Create logger instance
export const logger = winston.createLogger({
  level: config.logging.level,
  format: fileFormat,
  defaultMeta: { service: 'auth-service' },
  transports: [
    // Console transport
    new winston.transports.Console({
      format: consoleFormat,
    }),
    
    // File transport for all logs
    new winston.transports.File({
      filename: config.logging.file,
      format: fileFormat,
    }),
    
    // File transport for errors only
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      format: fileFormat,
    }),
  ],
});

// Request logger middleware
export const requestLogger = (req: any, res: any, next: any) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    };
    
    if (res.statusCode >= 400) {
      logger.warn('HTTP Request', logData);
    } else {
      logger.info('HTTP Request', logData);
    }
  });
  
  next();
};

// Error logger
export const errorLogger = (error: Error, req?: any) => {
  const errorData = {
    message: error.message,
    stack: error.stack,
    ...(req && {
      method: req.method,
      url: req.url,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    }),
  };
  
  logger.error('Application Error', errorData);
};

// Authentication specific loggers
export const authLogger = {
  loginAttempt: (email: string, ip: string, success: boolean, reason?: string) => {
    logger.info('Login Attempt', {
      email,
      ip,
      success,
      reason,
    });
  },
  
  tokenGenerated: (userId: string, tokenType: 'access' | 'refresh') => {
    logger.info('Token Generated', {
      userId,
      tokenType,
    });
  },
  
  tokenVerified: (userId: string, tokenType: 'access' | 'refresh', valid: boolean) => {
    logger.info('Token Verified', {
      userId,
      tokenType,
      valid,
    });
  },
  
  userRegistered: (userId: string, email: string) => {
    logger.info('User Registered', {
      userId,
      email,
    });
  },
  
  sessionCreated: (userId: string, sessionId: string) => {
    logger.info('Session Created', {
      userId,
      sessionId,
    });
  },
  
  sessionDestroyed: (userId: string, sessionId: string) => {
    logger.info('Session Destroyed', {
      userId,
      sessionId,
    });
  },
};
