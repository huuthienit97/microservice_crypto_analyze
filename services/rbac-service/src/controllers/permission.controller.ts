import { Request, Response } from 'express';
import { database } from '../utils/database';
import { logger } from '../utils/logger';
import { CreatePermissionRequest, ApiResponse } from '../types';

export const listPermissions = async (req: Request, res: Response) => {
  try {
    const { resource, action } = req.query;
    let query = `
      SELECT p.id, p.name, p.resource, p.action, p.description, p.created_at,
             COUNT(rp.role_id) as role_count
      FROM permissions p
      LEFT JOIN role_permissions rp ON p.id = rp.permission_id
    `;
    const params: any[] = [];
    const conditions: string[] = [];

    if (resource) {
      conditions.push(`p.resource = $${params.length + 1}`);
      params.push(resource);
    }

    if (action) {
      conditions.push(`p.action = $${params.length + 1}`);
      params.push(action);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += `
      GROUP BY p.id, p.name, p.resource, p.action, p.description, p.created_at
      ORDER BY p.resource, p.action
    `;

    const result = await database.query(query, params);
    
    return res.json({
      success: true,
      message: 'Permissions retrieved successfully',
      data: result.rows
    });
  } catch (error: any) {
    logger.error('Error listing permissions', { error: error.message });
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve permissions'
    });
  }
};

export const getPermission = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await database.query(`
      SELECT p.id, p.name, p.resource, p.action, p.description, p.created_at,
             COUNT(rp.role_id) as role_count
      FROM permissions p
      LEFT JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE p.id = $1
      GROUP BY p.id, p.name, p.resource, p.action, p.description, p.created_at
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Permission not found'
      });
    }
    
    return res.json({
      success: true,
      message: 'Permission retrieved successfully',
      data: result.rows[0]
    });
  } catch (error: any) {
    logger.error('Error getting permission', { error: error.message, permissionId: req.params.id });
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve permission'
    });
  }
};

export const createPermission = async (req: Request, res: Response) => {
  try {
    const { name, resource, action, description }: CreatePermissionRequest = req.body;

    if (!name || !resource || !action || !description) {
      return res.status(400).json({
        success: false,
        message: 'name, resource, action, and description are required'
      });
    }

    const result = await database.query(`
      INSERT INTO permissions (name, resource, action, description)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, resource, action, description, created_at
    `, [name, resource, action, description]);

    logger.info('Permission created successfully', { 
      permissionId: result.rows[0].id, 
      name: result.rows[0].name 
    });
    
    return res.status(201).json({
      success: true,
      message: 'Permission created successfully',
      data: result.rows[0]
    });
  } catch (error: any) {
    logger.error('Error creating permission', { error: error.message, body: req.body });
    
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({
        success: false,
        message: 'Permission with this name already exists'
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Failed to create permission'
      });
    }
  }
};

export const updatePermission = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, resource, action, description } = req.body;

    if (!name || !resource || !action || !description) {
      return res.status(400).json({
        success: false,
        message: 'name, resource, action, and description are required'
      });
    }

    const result = await database.query(`
      UPDATE permissions 
      SET name = $1, resource = $2, action = $3, description = $4
      WHERE id = $5
      RETURNING id, name, resource, action, description, created_at
    `, [name, resource, action, description, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Permission not found'
      });
    }

    logger.info('Permission updated successfully', { permissionId: id, name });
    
    return res.json({
      success: true,
      message: 'Permission updated successfully',
      data: result.rows[0]
    });
  } catch (error: any) {
    logger.error('Error updating permission', { error: error.message, permissionId: req.params.id });
    
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({
        success: false,
        message: 'Permission with this name already exists'
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Failed to update permission'
      });
    }
  }
};

export const deletePermission = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await database.query(`
      DELETE FROM permissions 
      WHERE id = $1
      RETURNING id, name
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Permission not found'
      });
    }

    logger.info('Permission deleted successfully', { 
      permissionId: id, 
      name: result.rows[0].name 
    });
    
    return res.json({
      success: true,
      message: 'Permission deleted successfully'
    });
  } catch (error: any) {
    logger.error('Error deleting permission', { error: error.message, permissionId: req.params.id });
    return res.status(500).json({
      success: false,
      message: 'Failed to delete permission'
    });
  }
};

export const getPermissionsByResource = async (req: Request, res: Response) => {
  try {
    const { resource } = req.params;

    const result = await database.query(`
      SELECT p.id, p.name, p.resource, p.action, p.description, p.created_at,
             COUNT(rp.role_id) as role_count
      FROM permissions p
      LEFT JOIN role_permissions rp ON p.id = rp.permission_id
      WHERE p.resource = $1
      GROUP BY p.id, p.name, p.resource, p.action, p.description, p.created_at
      ORDER BY p.action
    `, [resource]);
    
    return res.json({
      success: true,
      message: `Permissions for resource '${resource}' retrieved successfully`,
      data: result.rows
    });
  } catch (error: any) {
    logger.error('Error getting permissions by resource', { 
      error: error.message, 
      resource: req.params.resource 
    });
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve permissions by resource'
    });
  }
};
