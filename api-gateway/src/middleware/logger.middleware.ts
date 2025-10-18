import { Request, Response, NextFunction } from 'express';
import { logger, requestLogger } from '../utils/logger';

// Request timing middleware
export const requestTiming = (req: Request, res: Response, next: NextFunction): void => {
  req.startTime = Date.now();
  next();
};

// Request logging middleware
export const requestLogging = requestLogger;

// Response logging middleware
export const responseLogging = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = req.startTime || Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const logData = {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      contentLength: res.get('Content-Length'),
      timestamp: new Date().toISOString()
    };

    // Log based on status code
    if (res.statusCode >= 400) {
      logger.warn('HTTP Error Response', logData);
    } else {
      logger.info('HTTP Request', logData);
    }
  });

  next();
};

// Service communication logging
export const serviceCommunicationLogging = (req: Request, res: Response, next: NextFunction): void => {
  if (req.isInternal) {
    const startTime = Date.now();
    
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      
      logger.info('Service Communication', {
        fromService: req.serviceName,
        method: req.method,
        url: req.url,
        statusCode: res.statusCode,
        duration,
        ip: req.ip
      });
    });
  }

  next();
};

// Error logging middleware
export const errorLogging = (err: Error, req: Request, res: Response, next: NextFunction): void => {
  logger.error('Request Error', {
    error: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString()
  });

  next(err);
};

// Performance monitoring middleware
export const performanceMonitoring = (req: Request, res: Response, next: NextFunction): void => {
  const startTime = process.hrtime();
  
  res.on('finish', () => {
    const [seconds, nanoseconds] = process.hrtime(startTime);
    const duration = seconds * 1000 + nanoseconds / 1000000; // Convert to milliseconds
    
    // Log slow requests (> 1 second)
    if (duration > 1000) {
      logger.warn('Slow Request Detected', {
        method: req.method,
        url: req.url,
        duration: Math.round(duration),
        ip: req.ip,
        userAgent: req.get('User-Agent')
      });
    }
  });

  next();
};

// Memory usage monitoring
export const memoryMonitoring = (req: Request, res: Response, next: NextFunction): void => {
  const memUsage = process.memoryUsage();
  
  // Log high memory usage (> 100MB)
  if (memUsage.heapUsed > 100 * 1024 * 1024) {
    logger.warn('High Memory Usage', {
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + 'MB',
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + 'MB',
      external: Math.round(memUsage.external / 1024 / 1024) + 'MB',
      rss: Math.round(memUsage.rss / 1024 / 1024) + 'MB'
    });
  }

  next();
};
