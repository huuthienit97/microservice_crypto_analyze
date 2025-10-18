import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { JwtPayload } from '../types';
import { logger } from '../utils/logger';

// Extend Request interface
interface AuthRequest extends Request {
  user?: JwtPayload;
  isAuthenticated?: boolean;
}

// JWT Authentication middleware
export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Access token required',
      code: 'MISSING_TOKEN'
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, config.auth.jwtSecret) as JwtPayload;
    req.user = decoded;
    req.isAuthenticated = true;
    
    logger.info('Token authenticated', {
      userId: decoded.user_id,
      email: decoded.email,
      url: req.url,
      method: req.method
    });
    
    next();
  } catch (error: any) {
    logger.warn('Token authentication failed', {
      error: error.message,
      token: token.substring(0, 20) + '...',
      url: req.url,
      method: req.method
    });

    res.status(403).json({
      success: false,
      message: 'Invalid or expired token',
      code: 'INVALID_TOKEN'
    });
  }
};

// Optional authentication middleware (doesn't fail if no token)
export const optionalAuth = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    req.isAuthenticated = false;
    next();
    return;
  }

  try {
    const decoded = jwt.verify(token, config.auth.jwtSecret) as JwtPayload;
    req.user = decoded;
    req.isAuthenticated = true;
    
    logger.info('Optional token authenticated', {
      userId: decoded.user_id,
      email: decoded.email,
      url: req.url,
      method: req.method
    });
  } catch (error: any) {
    logger.warn('Optional token authentication failed', {
      error: error.message,
      url: req.url,
      method: req.method
    });
    
    req.isAuthenticated = false;
  }

  next();
};

// Admin role check middleware
export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (!req.isAuthenticated || !req.user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required',
      code: 'AUTH_REQUIRED'
    });
    return;
  }

  // Check if user has admin role (you might need to fetch this from user service)
  // For now, we'll assume admin role is in the JWT payload
  if (req.user.role && req.user.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: 'Admin access required',
      code: 'ADMIN_REQUIRED'
    });
    return;
  }

  next();
};

// User ID validation middleware
export const validateUserId = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (!req.isAuthenticated || !req.user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required',
      code: 'AUTH_REQUIRED'
    });
    return;
  }

  const userId = req.params.userId || req.body.userId;
  if (userId && userId !== req.user.user_id) {
    res.status(403).json({
      success: false,
      message: 'Access denied: User ID mismatch',
      code: 'USER_ID_MISMATCH'
    });
    return;
  }

  next();
};

// Token format validation
export const validateTokenFormat = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  
  if (authHeader && !authHeader.startsWith('Bearer ')) {
    res.status(400).json({
      success: false,
      message: 'Invalid authorization header format. Expected: Bearer <token>',
      code: 'INVALID_AUTH_FORMAT'
    });
    return;
  }

  next();
};
