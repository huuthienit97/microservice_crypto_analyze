import { database } from '../utils/database';
import { cacheService } from './cache.service';
import { logger } from '../utils/logger';
import { 
  Role, 
  Permission, 
  UserRole, 
  RoleWithPermissions, 
  CheckPermissionResponse,
  AssignRoleRequest 
} from '../types';

class RbacService {
  async getUserRoles(userId: string): Promise<Role[]> {
    try {
      const query = `
        SELECT r.id, r.name, r.description, r.created_at
        FROM roles r
        INNER JOIN user_roles ur ON r.id = ur.role_id
        WHERE ur.user_id = $1
        ORDER BY r.name
      `;
      
      const result = await database.query(query, [userId]);
      return result.rows;
    } catch (error: any) {
      logger.error('Error getting user roles', { 
        error: error.message, 
        userId 
      });
      throw error;
    }
  }

  async getUserPermissions(userId: string): Promise<Permission[]> {
    try {
      // Try cache first
      const cachedPermissions = await cacheService.getCachedPermissions(userId);
      if (cachedPermissions) {
        return cachedPermissions;
      }

      // Get from database
      const query = `
        SELECT DISTINCT p.id, p.name, p.resource, p.action, p.description, p.created_at
        FROM permissions p
        INNER JOIN role_permissions rp ON p.id = rp.permission_id
        INNER JOIN user_roles ur ON rp.role_id = ur.role_id
        WHERE ur.user_id = $1
        ORDER BY p.resource, p.action
      `;
      
      const result = await database.query(query, [userId]);
      const permissions = result.rows;

      // Cache the permissions
      await cacheService.setCachedPermissions(userId, permissions);

      return permissions;
    } catch (error: any) {
      logger.error('Error getting user permissions', { 
        error: error.message, 
        userId 
      });
      throw error;
    }
  }

  async checkPermission(userId: string, permission: string): Promise<CheckPermissionResponse> {
    try {
      const userPermissions = await this.getUserPermissions(userId);
      const hasPermission = userPermissions.some(p => p.name === permission);
      
      const matchedPermissions = userPermissions
        .filter(p => p.name === permission)
        .map(p => p.name);

      return {
        hasPermission,
        matchedPermissions,
        userId
      };
    } catch (error: any) {
      logger.error('Error checking permission', { 
        error: error.message, 
        userId, 
        permission 
      });
      throw error;
    }
  }

  async checkMultiplePermissions(userId: string, permissions: string[]): Promise<Record<string, boolean>> {
    try {
      const userPermissions = await this.getUserPermissions(userId);
      const userPermissionNames = userPermissions.map(p => p.name);
      
      const result: Record<string, boolean> = {};
      for (const permission of permissions) {
        result[permission] = userPermissionNames.includes(permission);
      }
      
      return result;
    } catch (error: any) {
      logger.error('Error checking multiple permissions', { 
        error: error.message, 
        userId, 
        permissions 
      });
      throw error;
    }
  }

  async assignRoleToUser(userId: string, roleId: string, assignedBy: string): Promise<boolean> {
    try {
      await database.transaction(async (client) => {
        // Check if role exists
        const roleQuery = 'SELECT id FROM roles WHERE id = $1';
        const roleResult = await client.query(roleQuery, [roleId]);
        
        if (roleResult.rows.length === 0) {
          throw new Error('Role not found');
        }

        // Check if user already has this role
        const existingQuery = 'SELECT user_id FROM user_roles WHERE user_id = $1 AND role_id = $2';
        const existingResult = await client.query(existingQuery, [userId, roleId]);
        
        if (existingResult.rows.length > 0) {
          throw new Error('User already has this role');
        }

        // Assign role
        const assignQuery = `
          INSERT INTO user_roles (user_id, role_id, assigned_by, assigned_at)
          VALUES ($1, $2, $3, NOW())
        `;
        await client.query(assignQuery, [userId, roleId, assignedBy]);
      });

      // Invalidate user's permission cache
      await cacheService.invalidateUserPermissions(userId);

      logger.info('Role assigned to user', { userId, roleId, assignedBy });
      return true;
    } catch (error: any) {
      logger.error('Error assigning role to user', { 
        error: error.message, 
        userId, 
        roleId, 
        assignedBy 
      });
      throw error;
    }
  }

  async removeRoleFromUser(userId: string, roleId: string): Promise<boolean> {
    try {
      await database.transaction(async (client) => {
        const query = 'DELETE FROM user_roles WHERE user_id = $1 AND role_id = $2';
        const result = await client.query(query, [userId, roleId]);
        
        if (result.rowCount === 0) {
          throw new Error('User role not found');
        }
      });

      // Invalidate user's permission cache
      await cacheService.invalidateUserPermissions(userId);

      logger.info('Role removed from user', { userId, roleId });
      return true;
    } catch (error: any) {
      logger.error('Error removing role from user', { 
        error: error.message, 
        userId, 
        roleId 
      });
      throw error;
    }
  }

  async getRolesByIds(roleIds: string[]): Promise<Role[]> {
    try {
      if (roleIds.length === 0) return [];

      const placeholders = roleIds.map((_, index) => `$${index + 1}`).join(',');
      const query = `
        SELECT id, name, description, created_at
        FROM roles
        WHERE id IN (${placeholders})
        ORDER BY name
      `;
      
      const result = await database.query(query, roleIds);
      return result.rows;
    } catch (error: any) {
      logger.error('Error getting roles by IDs', { 
        error: error.message, 
        roleIds 
      });
      throw error;
    }
  }

  async getPermissionsByRoleId(roleId: string): Promise<Permission[]> {
    try {
      const query = `
        SELECT p.id, p.name, p.resource, p.action, p.description, p.created_at
        FROM permissions p
        INNER JOIN role_permissions rp ON p.id = rp.permission_id
        WHERE rp.role_id = $1
        ORDER BY p.resource, p.action
      `;
      
      const result = await database.query(query, [roleId]);
      return result.rows;
    } catch (error: any) {
      logger.error('Error getting permissions by role ID', { 
        error: error.message, 
        roleId 
      });
      throw error;
    }
  }

  async getAllRoles(): Promise<Role[]> {
    try {
      const query = `
        SELECT id, name, description, created_at
        FROM roles
        ORDER BY name
      `;
      
      const result = await database.query(query);
      return result.rows;
    } catch (error: any) {
      logger.error('Error getting all roles', { error: error.message });
      throw error;
    }
  }

  async getAllPermissions(): Promise<Permission[]> {
    try {
      const query = `
        SELECT id, name, resource, action, description, created_at
        FROM permissions
        ORDER BY resource, action
      `;
      
      const result = await database.query(query);
      return result.rows;
    } catch (error: any) {
      logger.error('Error getting all permissions', { error: error.message });
      throw error;
    }
  }

  async getRoleWithPermissions(roleId: string): Promise<RoleWithPermissions | null> {
    try {
      const roleQuery = 'SELECT id, name, description, created_at FROM roles WHERE id = $1';
      const roleResult = await database.query(roleQuery, [roleId]);
      
      if (roleResult.rows.length === 0) {
        return null;
      }

      const permissions = await this.getPermissionsByRoleId(roleId);
      
      return {
        ...roleResult.rows[0],
        permissions
      };
    } catch (error: any) {
      logger.error('Error getting role with permissions', { 
        error: error.message, 
        roleId 
      });
      throw error;
    }
  }

  async invalidateUserCache(userId: string): Promise<boolean> {
    try {
      return await cacheService.invalidateUserPermissions(userId);
    } catch (error: any) {
      logger.error('Error invalidating user cache', { 
        error: error.message, 
        userId 
      });
      return false;
    }
  }
}

export const rbacService = new RbacService();
