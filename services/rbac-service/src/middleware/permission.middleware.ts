import { Request, Response, NextFunction } from 'express';
import { rbacService } from '../services/rbac.service';
import { logger } from '../utils/logger';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    [key: string]: any;
  };
}

export const requirePermission = (permission: string) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const permissionCheck = await rbacService.checkPermission(userId, permission);
      
      if (!permissionCheck.hasPermission) {
        logger.warn('Permission denied', {
          userId,
          permission,
          userEmail: req.user?.email
        });
        
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
          requiredPermission: permission
        });
      }

      logger.debug('Permission granted', {
        userId,
        permission,
        matchedPermissions: permissionCheck.matchedPermissions
      });

      return next();
    } catch (error: any) {
      logger.error('Permission middleware error', {
        error: error.message,
        permission,
        userId: req.user?.id
      });
      
      return res.status(500).json({
        success: false,
        message: 'Permission check failed'
      });
    }
  };
};

export const requireRole = (roleName: string) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const userRoles = await rbacService.getUserRoles(userId);
      const hasRole = userRoles.some(role => role.name === roleName);
      
      if (!hasRole) {
        logger.warn('Role denied', {
          userId,
          requiredRole: roleName,
          userRoles: userRoles.map(r => r.name),
          userEmail: req.user?.email
        });
        
        return res.status(403).json({
          success: false,
          message: 'Insufficient role',
          requiredRole: roleName
        });
      }

      logger.debug('Role granted', {
        userId,
        role: roleName,
        userRoles: userRoles.map(r => r.name)
      });

      return next();
    } catch (error: any) {
      logger.error('Role middleware error', {
        error: error.message,
        role: roleName,
        userId: req.user?.id
      });
      
      return res.status(500).json({
        success: false,
        message: 'Role check failed'
      });
    }
  };
};

export const requireAnyPermission = (permissions: string[]) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const permissionChecks = await rbacService.checkMultiplePermissions(userId, permissions);
      const hasAnyPermission = Object.values(permissionChecks).some(hasPermission => hasPermission);
      
      if (!hasAnyPermission) {
        logger.warn('Any permission denied', {
          userId,
          requiredPermissions: permissions,
          userEmail: req.user?.email
        });
        
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
          requiredPermissions: permissions
        });
      }

      logger.debug('Any permission granted', {
        userId,
        permissions,
        permissionChecks
      });

      return next();
    } catch (error: any) {
      logger.error('Any permission middleware error', {
        error: error.message,
        permissions,
        userId: req.user?.id
      });
      
      return res.status(500).json({
        success: false,
        message: 'Permission check failed'
      });
    }
  };
};

export const requireAllPermissions = (permissions: string[]) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const permissionChecks = await rbacService.checkMultiplePermissions(userId, permissions);
      const hasAllPermissions = Object.values(permissionChecks).every(hasPermission => hasPermission);
      
      if (!hasAllPermissions) {
        logger.warn('All permissions denied', {
          userId,
          requiredPermissions: permissions,
          permissionChecks,
          userEmail: req.user?.email
        });
        
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
          requiredPermissions: permissions
        });
      }

      logger.debug('All permissions granted', {
        userId,
        permissions,
        permissionChecks
      });

      return next();
    } catch (error: any) {
      logger.error('All permissions middleware error', {
        error: error.message,
        permissions,
        userId: req.user?.id
      });
      
      return res.status(500).json({
        success: false,
        message: 'Permission check failed'
      });
    }
  };
};
