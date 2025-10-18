import { Request, Response, NextFunction } from 'express';
import { logger, errorLogger } from '../utils/logger';

// Custom error class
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
  // Handle SMTP errors
  else if (error.name === 'SMTPError') {
    statusCode = 502;
    message = 'Email service temporarily unavailable';
  }
  // Handle template errors
  else if (error.message.includes('Template')) {
    statusCode = 500;
    message = 'Template processing error';
  }
  // Handle nodemailer errors
  else if (error.name === 'NodemailerError') {
    statusCode = 502;
    message = 'Email delivery failed';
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
  logger.warn('Route not found', {
    url: req.url,
    method: req.method,
    ip: req.ip
  });

  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.url
  });
};

// Async error wrapper
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Validation error handler
export const handleValidationError = (error: any) => {
  if (error.isJoi) {
    const errors = error.details.map((detail: any) => detail.message);
    return new AppError(`Validation failed: ${errors.join(', ')}`, 400);
  }
  return error;
};

// Database error handler
export const handleDatabaseError = (error: any) => {
  logger.error('Database error', { error: error.message, code: error.code });
  
  if (error.code === '23505') {
    return new AppError('Resource already exists', 409);
  }
  if (error.code === '23503') {
    return new AppError('Referenced resource does not exist', 400);
  }
  if (error.code === '23502') {
    return new AppError('Required field is missing', 400);
  }
  
  return new AppError('Database operation failed', 500);
};

// SMTP error handler
export const handleSMTPError = (error: any) => {
  logger.error('SMTP error', { error: error.message, code: error.code });
  
  if (error.code === 'EAUTH') {
    return new AppError('SMTP authentication failed', 502);
  }
  if (error.code === 'ECONNECTION') {
    return new AppError('SMTP connection failed', 502);
  }
  if (error.code === 'ETIMEDOUT') {
    return new AppError('SMTP timeout', 502);
  }
  
  return new AppError('Email delivery failed', 502);
};
