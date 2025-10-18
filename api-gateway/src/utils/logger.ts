import winston from 'winston';
import path from 'path';
import { config } from '../config';

// Create logger instance
const logger = winston.createLogger({
  level: config.logging.level,
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'api-gateway' },
  transports: [
    // Write all logs with importance level of `error` or less to `error.log`
    new winston.transports.File({ 
      filename: path.join(process.cwd(), 'logs', 'error.log'), 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // Write all logs with importance level of `info` or less to `api-gateway.log`
    new winston.transports.File({ 
      filename: path.join(process.cwd(), 'logs', 'api-gateway.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  ],
});

// If we're not in production then log to the `console` with the format:
// `${info.level}: ${info.message} JSON.stringify({ ...rest }) `
if (config.server.nodeEnv !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }));
}

// Request logger middleware
export const requestLogger = (req: any, res: any, next: any) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info('Gateway Request', {
      method: req.method,
      url: req.url,
      service: req.serviceName || 'unknown',
      status: res.statusCode,
      duration,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      isInternal: req.isInternal || false
    });
  });
  
  next();
};

// Service communication logger
export const serviceLogger = {
  serviceCall: (fromService: string, toService: string, endpoint: string, status: 'success' | 'error', responseTime: number, error?: string) => {
    logger.info('Service Communication', { 
      fromService, 
      toService, 
      endpoint, 
      status, 
      responseTime,
      error 
    });
  },
  
  proxyRequest: (targetService: string, method: string, url: string, statusCode: number, responseTime: number) => {
    logger.info('Proxy Request', { 
      targetService, 
      method, 
      url, 
      statusCode, 
      responseTime 
    });
  },
  
  circuitBreakerTriggered: (serviceName: string, state: string, failureCount: number) => {
    logger.warn('Circuit Breaker Triggered', { 
      serviceName, 
      state, 
      failureCount 
    });
  },
  
  rateLimitExceeded: (ip: string, service: string, limit: number) => {
    logger.warn('Rate Limit Exceeded', { 
      ip, 
      service, 
      limit 
    });
  }
};

// Error logger
export const errorLogger = (error: Error, req?: any) => {
  logger.error('Gateway Error', {
    message: error.message,
    stack: error.stack,
    url: req?.url,
    method: req?.method,
    service: req?.serviceName,
    ip: req?.ip,
    userAgent: req?.get('User-Agent')
  });
};

// Health check logger
export const healthLogger = {
  serviceHealthCheck: (serviceName: string, status: 'healthy' | 'unhealthy', responseTime: number, error?: string) => {
    logger.info('Service Health Check', { 
      serviceName, 
      status, 
      responseTime, 
      error 
    });
  },
  
  gatewayHealthCheck: (status: 'healthy' | 'unhealthy', services: any[]) => {
    logger.info('Gateway Health Check', { 
      status, 
      servicesCount: services.length,
      healthyServices: services.filter(s => s.status === 'healthy').length
    });
  }
};

export { logger };
