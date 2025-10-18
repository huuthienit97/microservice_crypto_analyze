import { Request, Response, NextFunction } from 'express';
import { rbacClient } from '../utils/rbacClient';
import { logger } from '../utils/logger';
import jwt from 'jsonwebtoken';
import { config } from '../config';

interface AuthRequest extends Request {
  user?: { user_id: string; email: string };
}

export const requirePermissionOrInternal = (permission: string) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // Check if this is an internal service request
      if (req.headers['x-internal-service']) {
        // Skip RBAC for internal service calls
        return next();
      }

      // For external requests, check RBAC
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const token = authHeader.split(' ')[1];
      let decoded: any;
      
      try {
        decoded = jwt.verify(token, config.auth.jwtSecret) as any;
        logger.info('JWT decoded successfully', { userId: decoded.user_id, email: decoded.email });
        
        if (!decoded.user_id) {
          logger.warn('JWT missing user_id', { decoded });
          return res.status(401).json({
            success: false,
            message: 'Invalid token'
          });
        }
      } catch (jwtError: any) {
        logger.error('JWT verification failed', { error: jwtError.message, token: token.substring(0, 20) + '...' });
        return res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
      }

      // Check permission via RBAC service
      const hasPermission = await rbacClient.checkPermission(decoded.user_id, permission);
      
      if (!hasPermission) {
        logger.warn('Permission denied', {
          userId: decoded.user_id,
          permission,
          path: req.path
        });
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
          required: permission
        });
      }

      req.user = decoded;
      return next();
    } catch (error: any) {
      logger.error('RBAC middleware error', { error: error.message });
      return res.status(401).json({
        success: false,
        message: 'Authentication failed'
      });
    }
  };
};
