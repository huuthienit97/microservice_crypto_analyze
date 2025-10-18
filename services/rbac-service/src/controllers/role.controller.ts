import { Request, Response } from 'express';
import { database } from '../utils/database';
import { logger } from '../utils/logger';
import { CreateRoleRequest, ApiResponse } from '../types';

export const listRoles = async (req: Request, res: Response) => {
  try {
    const roles = await database.query(`
      SELECT r.id, r.name, r.description, r.created_at,
             COUNT(ur.user_id) as user_count,
             COUNT(rp.permission_id) as permission_count
      FROM roles r
      LEFT JOIN user_roles ur ON r.id = ur.role_id
      LEFT JOIN role_permissions rp ON r.id = rp.role_id
      GROUP BY r.id, r.name, r.description, r.created_at
      ORDER BY r.name
    `);
    
    return res.json({
      success: true,
      message: 'Roles retrieved successfully',
      data: roles.rows
    });
  } catch (error: any) {
    logger.error('Error listing roles', { error: error.message });
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve roles'
    });
  }
};

export const getRole = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const roleResult = await database.query(`
      SELECT r.id, r.name, r.description, r.created_at,
             COUNT(ur.user_id) as user_count
      FROM roles r
      LEFT JOIN user_roles ur ON r.id = ur.role_id
      WHERE r.id = $1
      GROUP BY r.id, r.name, r.description, r.created_at
    `, [id]);

    if (roleResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Role not found'
      });
    }

    const permissionsResult = await database.query(`
      SELECT p.id, p.name, p.resource, p.action, p.description, p.created_at
      FROM permissions p
      INNER JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE rp.role_id = $1
      ORDER BY p.resource, p.action
    `, [id]);

    const role = {
      ...roleResult.rows[0],
      permissions: permissionsResult.rows
    };
    
    return res.json({
      success: true,
      message: 'Role retrieved successfully',
      data: role
    });
  } catch (error: any) {
    logger.error('Error getting role', { error: error.message, roleId: req.params.id });
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve role'
    });
  }
};

export const createRole = async (req: Request, res: Response) => {
  try {
    const { name, description, permissions = [] }: CreateRoleRequest = req.body;

    if (!name || !description) {
      return res.status(400).json({
        success: false,
        message: 'name and description are required'
      });
    }

    const result = await database.transaction(async (client) => {
      // Create role
      const roleResult = await client.query(`
        INSERT INTO roles (name, description)
        VALUES ($1, $2)
        RETURNING id, name, description, created_at
      `, [name, description]);

      const role = roleResult.rows[0];

      // Add permissions if provided
      if (permissions.length > 0) {
        for (const permissionId of permissions) {
          await client.query(`
            INSERT INTO role_permissions (role_id, permission_id)
            VALUES ($1, $2)
            ON CONFLICT (role_id, permission_id) DO NOTHING
          `, [role.id, permissionId]);
        }
      }

      return role;
    });

    logger.info('Role created successfully', { roleId: result.id, name });
    
    return res.status(201).json({
      success: true,
      message: 'Role created successfully',
      data: result
    });
  } catch (error: any) {
    logger.error('Error creating role', { error: error.message, body: req.body });
    
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({
        success: false,
        message: 'Role with this name already exists'
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Failed to create role'
      });
    }
  }
};

export const updateRole = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!name || !description) {
      return res.status(400).json({
        success: false,
        message: 'name and description are required'
      });
    }

    const result = await database.query(`
      UPDATE roles 
      SET name = $1, description = $2
      WHERE id = $3
      RETURNING id, name, description, created_at
    `, [name, description, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Role not found'
      });
    }

    logger.info('Role updated successfully', { roleId: id, name });
    
    return res.json({
      success: true,
      message: 'Role updated successfully',
      data: result.rows[0]
    });
  } catch (error: any) {
    logger.error('Error updating role', { error: error.message, roleId: req.params.id });
    
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({
        success: false,
        message: 'Role with this name already exists'
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Failed to update role'
      });
    }
  }
};

export const deleteRole = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await database.query(`
      DELETE FROM roles 
      WHERE id = $1
      RETURNING id, name
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Role not found'
      });
    }

    logger.info('Role deleted successfully', { roleId: id, name: result.rows[0].name });
    
    return res.json({
      success: true,
      message: 'Role deleted successfully'
    });
  } catch (error: any) {
    logger.error('Error deleting role', { error: error.message, roleId: req.params.id });
    return res.status(500).json({
      success: false,
      message: 'Failed to delete role'
    });
  }
};

export const addPermissionToRole = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { permissionId } = req.body;

    if (!permissionId) {
      return res.status(400).json({
        success: false,
        message: 'permissionId is required'
      });
    }

    await database.query(`
      INSERT INTO role_permissions (role_id, permission_id)
      VALUES ($1, $2)
      ON CONFLICT (role_id, permission_id) DO NOTHING
    `, [id, permissionId]);

    logger.info('Permission added to role', { roleId: id, permissionId });
    
    return res.json({
      success: true,
      message: 'Permission added to role successfully'
    });
  } catch (error: any) {
    logger.error('Error adding permission to role', { 
      error: error.message, 
      roleId: req.params.id,
      permissionId: req.body.permissionId 
    });
    return res.status(500).json({
      success: false,
      message: 'Failed to add permission to role'
    });
  }
};

export const removePermissionFromRole = async (req: Request, res: Response) => {
  try {
    const { id, permissionId } = req.params;

    const result = await database.query(`
      DELETE FROM role_permissions 
      WHERE role_id = $1 AND permission_id = $2
    `, [id, permissionId]);

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Role-permission relationship not found'
      });
    }

    logger.info('Permission removed from role', { roleId: id, permissionId });
    
    return res.json({
      success: true,
      message: 'Permission removed from role successfully'
    });
  } catch (error: any) {
    logger.error('Error removing permission from role', { 
      error: error.message, 
      roleId: req.params.id,
      permissionId: req.params.permissionId 
    });
    return res.status(500).json({
      success: false,
      message: 'Failed to remove permission from role'
    });
  }
};
