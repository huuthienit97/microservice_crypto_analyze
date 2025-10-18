import { Request, Response, NextFunction } from 'express';
import { logger, errorLogger } from '../utils/logger';

export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Error handler middleware
export const errorHandler = (
  error: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = 500;
  let message = 'Internal Server Error';
  let isOperational = false;

  // Handle custom AppError
  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
    isOperational = error.isOperational;
  }
  // Handle database errors
  else if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation Error';
  }
  else if (error.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid ID format';
  }
  else if ((error as any).code === '23505') { // PostgreSQL unique constraint violation
    statusCode = 409;
    message = 'Resource already exists';
  }
  else if ((error as any).code === '23503') { // PostgreSQL foreign key constraint violation
    statusCode = 400;
    message = 'Referenced resource does not exist';
  }
  else if ((error as any).code === '23502') { // PostgreSQL not null constraint violation
    statusCode = 400;
    message = 'Required field is missing';
  }
  // Handle JWT errors
  else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }
  else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
  }
  // Handle Redis errors
  else if (error.name === 'RedisError') {
    statusCode = 503;
    message = 'Service temporarily unavailable';
  }
  // Handle network errors
  else if (error.name === 'ECONNREFUSED') {
    statusCode = 503;
    message = 'Service unavailable';
  }
  // Handle timeout errors
  else if (error.name === 'TimeoutError') {
    statusCode = 408;
    message = 'Request timeout';
  }

  // Log error
  if (statusCode >= 500) {
    errorLogger(error, req);
  } else {
    logger.warn('Client error', {
      message: error.message,
      statusCode,
      url: req.url,
      method: req.method,
      ip: req.ip
    });
  }

  // Send error response
  const errorResponse: any = {
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && {
      stack: error.stack,
      details: error.message
    })
  };

  // Add specific error details for validation errors
  if (error.name === 'ValidationError' && 'details' in error) {
    errorResponse.errors = (error as any).details.map((detail: any) => detail.message);
  }

  res.status(statusCode).json(errorResponse);
};

// 404 handler
export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl
  });
};

// Async handler wrapper
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
