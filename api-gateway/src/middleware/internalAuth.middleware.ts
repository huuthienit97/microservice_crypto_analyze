import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger } from '../utils/logger';

// Extend Request interface for internal service communication
interface InternalRequest extends Request {
  serviceName?: string;
  isInternal?: boolean;
}

// Internal service authentication middleware
export const authenticateInternalService = (req: InternalRequest, res: Response, next: NextFunction): void => {
  const internalServiceHeader = req.headers['x-internal-service'] as string;
  const authHeader = req.headers['authorization'] as string;

  // Check if this is an internal service request
  if (!internalServiceHeader) {
    // This is an external request, continue to next middleware
    req.isInternal = false;
    next();
    return;
  }

  // Validate internal service header
  const validServices = ['auth-service', 'user-service', 'email-service', 'rbac-service', 'api-gateway'];
  if (!validServices.includes(internalServiceHeader)) {
    logger.warn('Invalid internal service header', {
      service: internalServiceHeader,
      ip: req.ip,
      url: req.url,
      method: req.method
    });

    res.status(403).json({
      success: false,
      message: 'Invalid internal service',
      code: 'INVALID_INTERNAL_SERVICE'
    });
    return;
  }

  // Validate internal API secret
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logger.warn('Missing internal service authorization', {
      service: internalServiceHeader,
      ip: req.ip,
      url: req.url,
      method: req.method
    });

    res.status(401).json({
      success: false,
      message: 'Internal service authorization required',
      code: 'MISSING_INTERNAL_AUTH'
    });
    return;
  }

  const token = authHeader.split(' ')[1];
  if (token !== config.auth.internalApiSecret) {
    logger.warn('Invalid internal service secret', {
      service: internalServiceHeader,
      ip: req.ip,
      url: req.url,
      method: req.method
    });

    res.status(403).json({
      success: false,
      message: 'Invalid internal service secret',
      code: 'INVALID_INTERNAL_SECRET'
    });
    return;
  }

  // Set internal service properties
  req.serviceName = internalServiceHeader;
  req.isInternal = true;

  logger.info('Internal service authenticated', {
    service: internalServiceHeader,
    url: req.url,
    method: req.method,
    ip: req.ip
  });

  next();
};

// Service-to-service communication logger
export const logInternalCommunication = (req: InternalRequest, res: Response, next: NextFunction): void => {
  if (req.isInternal) {
    const startTime = Date.now();
    
    res.on('finish', () => {
      const duration = Date.now() - startTime;
      
      logger.info('Internal service communication', {
        fromService: req.serviceName,
        toService: req.url.split('/')[2] || 'unknown', // Extract target service from URL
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

// Rate limiting for internal services
export const rateLimitInternalServices = (req: InternalRequest, res: Response, next: NextFunction): void => {
  if (req.isInternal) {
    // Internal services have higher rate limits
    // This is handled by the main rate limiter with different limits
    next();
    return;
  }

  // External requests use standard rate limiting
  next();
};

// Validate internal service headers
export const validateInternalHeaders = (req: InternalRequest, res: Response, next: NextFunction): void => {
  if (req.isInternal) {
    // Validate required headers for internal communication
    const requiredHeaders = ['x-internal-service', 'authorization'];
    const missingHeaders = requiredHeaders.filter(header => !req.headers[header]);

    if (missingHeaders.length > 0) {
      logger.warn('Missing required internal service headers', {
        missing: missingHeaders,
        service: req.serviceName,
        url: req.url,
        method: req.method
      });

      res.status(400).json({
        success: false,
        message: 'Missing required headers for internal service communication',
        missingHeaders,
        code: 'MISSING_INTERNAL_HEADERS'
      });
      return;
    }
  }

  next();
};

// Service health check middleware
export const checkServiceHealth = (req: InternalRequest, res: Response, next: NextFunction): void => {
  if (req.isInternal) {
    // Add service health information to request
    req.startTime = Date.now();
    next();
    return;
  }

  // For external requests, we might want to check if target service is healthy
  next();
};
