import { Request, Response, NextFunction } from 'express';
import { rbacClient } from '../utils/rbacClient';
import { logger } from '../utils/logger';
import jwt from 'jsonwebtoken';
import { config } from '../config';

interface AuthRequest extends Request {
  user?: { user_id: string; email: string };
}

export const requirePermission = (permission: string) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // Extract JWT from Authorization header
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, config.auth.jwtSecret) as any;
      
      if (!decoded.user_id) {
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
