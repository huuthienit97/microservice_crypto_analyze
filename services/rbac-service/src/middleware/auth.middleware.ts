import { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import { config } from '../config';
import { logger } from '../utils/logger';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    [key: string]: any;
  };
}

export const authenticateToken = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    // Verify token with Auth Service
    try {
      const authServiceUrl = `${config.services.apiGatewayUrl}/api/auth/verify`;
      const response = await axios.post(authServiceUrl, {}, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'X-Internal-Service': 'rbac-service',
          'Content-Type': 'application/json'
        }
      });

      if (response.data.success) {
        req.user = response.data.data.user;
        return next();
      } else {
        return res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
      }
    } catch (error: any) {
      logger.error('Token verification failed', {
        error: error.message,
        status: error.response?.status
      });
      
      return res.status(401).json({
        success: false,
        message: 'Token verification failed'
      });
    }
  } catch (error: any) {
    logger.error('Authentication middleware error', {
      error: error.message
    });
    
    return res.status(500).json({
      success: false,
      message: 'Authentication error'
    });
  }
};

export const requireInternalService = (req: Request, res: Response, next: NextFunction) => {
  try {
    const internalSecret = req.headers['x-internal-service'] as string;
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (internalSecret !== config.services.internalApiSecret && token !== config.services.internalApiSecret) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized - Invalid internal service secret'
      });
    }

    return next();
  } catch (error: any) {
    logger.error('Internal service middleware error', {
      error: error.message
    });
    
    return res.status(500).json({
      success: false,
      message: 'Internal service authentication error'
    });
  }
};

export const optionalAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      // No token provided, continue without authentication
      return next();
    }

    // Try to verify token, but don't fail if it's invalid
    try {
      const authServiceUrl = `${config.services.apiGatewayUrl}/api/auth/verify`;
      const response = await axios.post(authServiceUrl, {}, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'X-Internal-Service': 'rbac-service',
          'Content-Type': 'application/json'
        }
      });

      if (response.data.success) {
        req.user = response.data.data.user;
      }
    } catch (error: any) {
      // Token verification failed, but we continue without authentication
      logger.debug('Optional auth token verification failed', {
        error: error.message
      });
    }

    next();
  } catch (error: any) {
    logger.error('Optional authentication middleware error', {
      error: error.message
    });
    
    // Continue without authentication on error
    next();
  }
};
