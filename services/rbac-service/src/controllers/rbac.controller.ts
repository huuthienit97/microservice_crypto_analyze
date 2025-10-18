import { Request, Response } from 'express';
import { rbacService } from '../services/rbac.service';
import { logger } from '../utils/logger';
import { CheckPermissionRequest, AssignRoleRequest, ApiResponse } from '../types';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    [key: string]: any;
  };
}

export const checkPermission = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId, permission }: CheckPermissionRequest = req.body;

    if (!userId || !permission) {
      return res.status(400).json({
        success: false,
        message: 'userId and permission are required'
      });
    }

    const result = await rbacService.checkPermission(userId, permission);
    
    return res.json({
      success: true,
      message: 'Permission check completed',
      data: result
    });
  } catch (error: any) {
    logger.error('Error checking permission', {
      error: error.message,
      body: req.body
    });
    
    return res.status(500).json({
      success: false,
      message: 'Failed to check permission'
    });
  }
};

export const getUserRoles = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId is required'
      });
    }

    const roles = await rbacService.getUserRoles(userId);
    
    return res.json({
      success: true,
      message: 'User roles retrieved successfully',
      data: roles
    });
  } catch (error: any) {
    logger.error('Error getting user roles', {
      error: error.message,
      userId: req.params.userId
    });
    
    return res.status(500).json({
      success: false,
      message: 'Failed to get user roles'
    });
  }
};

export const getUserPermissions = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId is required'
      });
    }

    const permissions = await rbacService.getUserPermissions(userId);
    
    return res.json({
      success: true,
      message: 'User permissions retrieved successfully',
      data: permissions
    });
  } catch (error: any) {
    logger.error('Error getting user permissions', {
      error: error.message,
      userId: req.params.userId
    });
    
    return res.status(500).json({
      success: false,
      message: 'Failed to get user permissions'
    });
  }
};

export const assignRole = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const { roleId, assignedBy }: AssignRoleRequest = req.body;

    if (!userId || !roleId || !assignedBy) {
      return res.status(400).json({
        success: false,
        message: 'userId, roleId, and assignedBy are required'
      });
    }

    const success = await rbacService.assignRoleToUser(userId, roleId, assignedBy);
    
    if (success) {
      return res.json({
        success: true,
        message: 'Role assigned successfully'
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Failed to assign role'
      });
    }
  } catch (error: any) {
    logger.error('Error assigning role', {
      error: error.message,
      userId: req.params.userId,
      body: req.body
    });
    
    return res.status(500).json({
      success: false,
      message: 'Failed to assign role'
    });
  }
};

export const removeRole = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId, roleId } = req.params;

    if (!userId || !roleId) {
      return res.status(400).json({
        success: false,
        message: 'userId and roleId are required'
      });
    }

    const success = await rbacService.removeRoleFromUser(userId, roleId);
    
    if (success) {
      return res.json({
        success: true,
        message: 'Role removed successfully'
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'Failed to remove role'
      });
    }
  } catch (error: any) {
    logger.error('Error removing role', {
      error: error.message,
      userId: req.params.userId,
      roleId: req.params.roleId
    });
    
    return res.status(500).json({
      success: false,
      message: 'Failed to remove role'
    });
  }
};

export const checkMultiplePermissions = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId, permissions } = req.body;

    if (!userId || !permissions || !Array.isArray(permissions)) {
      return res.status(400).json({
        success: false,
        message: 'userId and permissions array are required'
      });
    }

    const result = await rbacService.checkMultiplePermissions(userId, permissions);
    
    return res.json({
      success: true,
      message: 'Multiple permissions check completed',
      data: result
    });
  } catch (error: any) {
    logger.error('Error checking multiple permissions', {
      error: error.message,
      body: req.body
    });
    
    return res.status(500).json({
      success: false,
      message: 'Failed to check permissions'
    });
  }
};

export const invalidateUserCache = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'userId is required'
      });
    }

    const success = await rbacService.invalidateUserCache(userId);
    
    return res.json({
      success,
      message: success ? 'User cache invalidated successfully' : 'Failed to invalidate user cache'
    });
  } catch (error: any) {
    logger.error('Error invalidating user cache', {
      error: error.message,
      userId: req.params.userId
    });
    
    return res.status(500).json({
      success: false,
      message: 'Failed to invalidate user cache'
    });
  }
};
