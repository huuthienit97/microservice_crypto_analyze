import { Request, Response } from 'express';
import { userService } from '../services/user.service';
import { logger } from '../utils/logger';
import { ApiResponse, CreateUserRequest, UpdateUserRequest, UserQueryParams } from '../types';
import { asyncHandler } from '../middleware/errorHandler.middleware';
import { config } from '../config';

export class UserController {
  /**
   * Create a new user
   */
  createUser = asyncHandler(async (req: Request, res: Response) => {
    const userData: CreateUserRequest = req.body;
    
    const user = await userService.createUser(userData);
    
    logger.info('User created via API', { userId: user.id, email: user.email });
    
    const response: ApiResponse = {
      success: true,
      data: user,
      message: 'User created successfully'
    };
    
    res.status(201).json(response);
  });

  /**
   * Get user by ID
   */
  getUserById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    
    const user = await userService.getUserById(id);
    
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
      return;
    }
    
    const response: ApiResponse = {
      success: true,
      data: user
    };
    
    res.json(response);
  });

  /**
   * Update user
   */
  updateUser = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userData: UpdateUserRequest = req.body;
    
    const user = await userService.updateUser(id, userData);
    
    logger.info('User updated via API', { userId: id, updatedFields: Object.keys(userData) });
    
    const response: ApiResponse = {
      success: true,
      data: user,
      message: 'User updated successfully'
    };
    
    res.json(response);
  });

  /**
   * Delete user (soft delete)
   */
  deleteUser = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    
    await userService.deleteUser(id);
    
    logger.info('User deleted via API', { userId: id });
    
    const response: ApiResponse = {
      success: true,
      message: 'User deleted successfully'
    };
    
    res.json(response);
  });

  /**
   * Get all users with pagination and filters
   */
  getUsers = asyncHandler(async (req: Request, res: Response) => {
    const queryParams: UserQueryParams = {
      page: req.query.page ? parseInt(req.query.page as string) : undefined,
      limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
      search: req.query.search as string,
      is_active: req.query.is_active ? req.query.is_active === 'true' : undefined,
      is_verified: req.query.is_verified ? req.query.is_verified === 'true' : undefined,
      sort_by: req.query.sort_by as string,
      sort_order: req.query.sort_order as 'asc' | 'desc'
    };
    
    const result = await userService.getUsers(queryParams);
    
    const response: ApiResponse = {
      success: true,
      data: result.data,
      message: 'Users retrieved successfully'
    };
    
    // Add pagination info to response
    (response as any).pagination = result.pagination;
    
    res.json(response);
  });

  /**
   * Get user by email
   */
  getUserByEmail = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.params;
    
    const user = await userService.getUserByEmail(email);
    
    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
      return;
    }
    
    const response: ApiResponse = {
      success: true,
      data: user
    };
    
    res.json(response);
  });

  /**
   * Get user statistics
   */
  getUserStats = asyncHandler(async (req: Request, res: Response) => {
    const { db } = await import('../utils/database');
    const query = 'SELECT * FROM user_stats';
    const result = await db.query(query);
    
    const stats = result.rows[0];
    
    const response: ApiResponse = {
      success: true,
      data: stats,
      message: 'User statistics retrieved successfully'
    };
    
    res.json(response);
  });

  /**
   * Create user (internal endpoint for auth-service)
   */
  createUserInternal = asyncHandler(async (req: Request, res: Response) => {
    // Verify internal API secret
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token || token !== config.services.internalApiSecret) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized - Invalid internal API secret'
      });
    }

    const userData = req.body;
    
    // Create user without password (auth-service handles authentication)
    const user = await userService.createUserInternal(userData);
    
    logger.info('User created via internal API', { userId: user.id, email: user.email });
    
    const response: ApiResponse = {
      success: true,
      data: user,
      message: 'User created successfully'
    };
    
    return res.status(201).json(response);
  });
}

export const userController = new UserController();
