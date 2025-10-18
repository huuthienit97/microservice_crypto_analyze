import { Request, Response, NextFunction } from 'express';
import { logger, errorLogger } from '../utils/logger';
import { GatewayError } from '../types';

// Custom error class for Gateway errors
export class AppError extends Error implements GatewayError {
  public statusCode: number;
  public service?: string;
  public isOperational: boolean;

  constructor(message: string, statusCode: number, service?: string) {
    super(message);
    this.statusCode = statusCode;
    this.service = service;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Global error handler middleware
export const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction): void => {
  let error = { ...err } as GatewayError;
  error.message = err.message;

  // Log the error
  errorLogger(err, req);

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = new AppError(message, 404);
  }

  // Mongoose duplicate key
  if (err.name === 'MongoError' && (err as any).code === 11000) {
    const message = 'Duplicate field value entered';
    error = new AppError(message, 400);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values((err as any).errors).map((val: any) => val.message).join(', ');
    error = new AppError(message, 400);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token';
    error = new AppError(message, 401);
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token expired';
    error = new AppError(message, 401);
  }

  // Proxy errors
  if (err.message.includes('ECONNREFUSED')) {
    const message = 'Service temporarily unavailable';
    error = new AppError(message, 502, 'proxy');
  }

  if (err.message.includes('ETIMEDOUT')) {
    const message = 'Service request timeout';
    error = new AppError(message, 504, 'proxy');
  }

  // Circuit breaker errors
  if (err.message.includes('Circuit breaker is OPEN')) {
    const message = 'Service temporarily unavailable due to high error rate';
    error = new AppError(message, 503, 'circuit-breaker');
  }

  // Rate limiting errors
  if (err.message.includes('Too many requests')) {
    const message = 'Rate limit exceeded';
    error = new AppError(message, 429, 'rate-limit');
  }

  // Default to 500 server error
  if (!error.statusCode) {
    error.statusCode = 500;
  }

  // Send error response
  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    service: error.service,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

// 404 handler for undefined routes
export const notFoundHandler = (req: Request, res: Response, next: NextFunction): void => {
  const error = new AppError(`Route ${req.originalUrl} not found`, 404);
  next(error);
};

// Async error handler wrapper
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Service-specific error handlers
export const handleProxyError = (serviceName: string, err: Error, req: Request, res: Response): void => {
  logger.error(`Proxy error for ${serviceName}`, {
    error: err.message,
    service: serviceName,
    url: req.url,
    method: req.method
  });

  res.status(502).json({
    success: false,
    message: `${serviceName} is temporarily unavailable`,
    service: serviceName,
    error: err.message
  });
};

export const handleCircuitBreakerError = (serviceName: string, req: Request, res: Response): void => {
  logger.warn(`Circuit breaker open for ${serviceName}`, {
    service: serviceName,
    url: req.url,
    method: req.method
  });

  res.status(503).json({
    success: false,
    message: `${serviceName} is temporarily unavailable due to high error rate`,
    service: serviceName,
    code: 'CIRCUIT_BREAKER_OPEN'
  });
};

export const handleRateLimitError = (req: Request, res: Response): void => {
  logger.warn('Rate limit exceeded', {
    ip: req.ip,
    url: req.url,
    method: req.method,
    userAgent: req.get('User-Agent')
  });

  res.status(429).json({
    success: false,
    message: 'Too many requests, please try again later',
    code: 'RATE_LIMIT_EXCEEDED'
  });
};
