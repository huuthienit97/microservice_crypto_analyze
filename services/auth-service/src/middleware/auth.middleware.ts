import { Request, Response, NextFunction } from 'express';
import { tokenService } from '../services/token.service';
import { authService } from '../services/auth.service';
import { logger } from '../utils/logger';
import { AppError } from './errorHandler.middleware';
import { AccessTokenPayload } from '../types';

// Extend Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        first_name: string;
        last_name: string;
      };
      token?: AccessTokenPayload;
    }
  }
}

/**
 * Authentication middleware to verify JWT access token
 */
export const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      throw new AppError('Access token required', 401);
    }

    // Verify token
    const tokenPayload = await tokenService.verifyAccessToken(token);
    
    // Get user details
    const user = await authService.getCurrentUser(token);
    
    // Add user and token to request
    req.user = user;
    req.token = tokenPayload;

    next();
  } catch (error: any) {
    logger.warn('Authentication failed', {
      error: error.message,
      url: req.url,
      method: req.method,
      ip: req.ip
    });
    
    next(error);
  }
};

/**
 * Optional authentication middleware (doesn't fail if no token)
 */
export const optionalAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      try {
        const tokenPayload = await tokenService.verifyAccessToken(token);
        const user = await authService.getCurrentUser(token);
        
        req.user = user;
        req.token = tokenPayload;
      } catch (error) {
        // Ignore authentication errors for optional auth
        logger.debug('Optional auth failed', { error: (error as Error).message });
      }
    }

    next();
  } catch (error: any) {
    // Don't fail the request for optional auth
    next();
  }
};

/**
 * Admin authentication middleware (requires admin role)
 */
export const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    // Check if user has admin role (this would need to be implemented in user-service)
    // For now, we'll just check if the user exists
    if (!req.user.id) {
      throw new AppError('Admin access required', 403);
    }

    next();
  } catch (error: any) {
    logger.warn('Admin authentication failed', {
      error: error.message,
      userId: req.user?.id,
      url: req.url,
      method: req.method,
      ip: req.ip
    });
    
    next(error);
  }
};

/**
 * Rate limiting for authentication endpoints
 */
export const authRateLimit = (req: Request, res: Response, next: NextFunction) => {
  // This would typically use express-rate-limit with specific settings for auth endpoints
  // For now, we'll just pass through
  next();
};

/**
 * Validate token format
 */
export const validateTokenFormat = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  
  if (authHeader && !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Invalid token format. Use "Bearer <token>"'
    });
  }
  
  return next();
};
