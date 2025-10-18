import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export const errorHandler = (
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  logger.error('Unhandled error', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  // Don't leak error details in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  const errorResponse = {
    success: false,
    message: isDevelopment ? error.message : 'Internal server error',
    ...(isDevelopment && { stack: error.stack })
  };

  // Handle specific error types
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      ...errorResponse,
      message: 'Validation error',
      details: error.details
    });
  }

  if (error.name === 'UnauthorizedError') {
    return res.status(401).json({
      ...errorResponse,
      message: 'Unauthorized'
    });
  }

  if (error.name === 'ForbiddenError') {
    return res.status(403).json({
      ...errorResponse,
      message: 'Forbidden'
    });
  }

  if (error.name === 'NotFoundError') {
    return res.status(404).json({
      ...errorResponse,
      message: 'Resource not found'
    });
  }

  // Default to 500
  return res.status(500).json(errorResponse);
};
