import { db } from '../utils/database';
import { logger } from '../utils/logger';
import { hashPassword } from '../utils/hashPassword';
import { 
  User, 
  CreateUserRequest, 
  UpdateUserRequest, 
  UserResponse, 
  UserQueryParams,
  PaginatedResponse 
} from '../types';
import { AppError } from '../middleware/errorHandler.middleware';

export class UserService {
  /**
   * Create a new user
   */
  async createUser(userData: CreateUserRequest): Promise<UserResponse> {
    try {
      // Check if user already exists
      const existingUser = await this.getUserByEmail(userData.email);
      if (existingUser) {
        throw new AppError('User with this email already exists', 409);
      }

      // Hash password
      const passwordHash = await hashPassword(userData.password);

      // Create user
      const query = `
        INSERT INTO users (email, password_hash, first_name, last_name)
        VALUES ($1, $2, $3, $4)
        RETURNING id, email, first_name, last_name, avatar_url, is_active, is_verified, created_at, updated_at
      `;
      
      const result = await db.query(query, [
        userData.email,
        passwordHash,
        userData.first_name,
        userData.last_name
      ]);

      const user = result.rows[0];
      
      logger.info('User created successfully', { userId: user.id, email: user.email });
      
      return this.formatUserResponse(user);
    } catch (error: any) {
      logger.error('Failed to create user', { error: error.message, email: userData.email });
      throw error;
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(id: string): Promise<UserResponse | null> {
    try {
      const query = `
        SELECT id, email, first_name, last_name, avatar_url, is_active, is_verified, created_at, updated_at
        FROM users 
        WHERE id = $1
      `;
      
      const result = await db.query(query, [id]);
      
      if (result.rows.length === 0) {
        return null;
      }

      return this.formatUserResponse(result.rows[0]);
    } catch (error: any) {
      logger.error('Failed to get user by ID', { error: error.message, userId: id });
      throw error;
    }
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<UserResponse | null> {
    try {
      const query = `
        SELECT id, email, first_name, last_name, avatar_url, is_active, is_verified, created_at, updated_at
        FROM users 
        WHERE email = $1
      `;
      
      const result = await db.query(query, [email]);
      
      if (result.rows.length === 0) {
        return null;
      }

      return this.formatUserResponse(result.rows[0]);
    } catch (error: any) {
      logger.error('Failed to get user by email', { error: error.message, email });
      throw error;
    }
  }

  /**
   * Update user
   */
  async updateUser(id: string, userData: UpdateUserRequest): Promise<UserResponse> {
    try {
      // Check if user exists
      const existingUser = await this.getUserById(id);
      if (!existingUser) {
        throw new AppError('User not found', 404);
      }

      // Build dynamic query
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (userData.first_name !== undefined) {
        updateFields.push(`first_name = $${paramCount++}`);
        values.push(userData.first_name);
      }
      if (userData.last_name !== undefined) {
        updateFields.push(`last_name = $${paramCount++}`);
        values.push(userData.last_name);
      }
      if (userData.avatar_url !== undefined) {
        updateFields.push(`avatar_url = $${paramCount++}`);
        values.push(userData.avatar_url);
      }
      if (userData.is_active !== undefined) {
        updateFields.push(`is_active = $${paramCount++}`);
        values.push(userData.is_active);
      }

      if (updateFields.length === 0) {
        throw new AppError('No fields to update', 400);
      }

      updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(id);

      const query = `
        UPDATE users 
        SET ${updateFields.join(', ')}
        WHERE id = $${paramCount}
        RETURNING id, email, first_name, last_name, avatar_url, is_active, is_verified, created_at, updated_at
      `;

      const result = await db.query(query, values);
      const user = result.rows[0];

      logger.info('User updated successfully', { userId: id, updatedFields: Object.keys(userData) });
      
      return this.formatUserResponse(user);
    } catch (error: any) {
      logger.error('Failed to update user', { error: error.message, userId: id });
      throw error;
    }
  }

  /**
   * Delete user (soft delete)
   */
  async deleteUser(id: string): Promise<void> {
    try {
      // Check if user exists
      const existingUser = await this.getUserById(id);
      if (!existingUser) {
        throw new AppError('User not found', 404);
      }

      // Soft delete by setting is_active to false
      const query = `
        UPDATE users 
        SET is_active = false, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `;

      await db.query(query, [id]);
      
      logger.info('User deleted successfully', { userId: id });
    } catch (error: any) {
      logger.error('Failed to delete user', { error: error.message, userId: id });
      throw error;
    }
  }

  /**
   * Get all users with pagination and filters
   */
  async getUsers(params: UserQueryParams): Promise<PaginatedResponse<UserResponse>> {
    try {
      const page = params.page || 1;
      const limit = params.limit || 10;
      const offset = (page - 1) * limit;

      // Build WHERE clause
      const whereConditions: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (params.search) {
        whereConditions.push(`(first_name ILIKE $${paramCount} OR last_name ILIKE $${paramCount} OR email ILIKE $${paramCount})`);
        values.push(`%${params.search}%`);
        paramCount++;
      }

      if (params.is_active !== undefined) {
        whereConditions.push(`is_active = $${paramCount}`);
        values.push(params.is_active);
        paramCount++;
      }

      if (params.is_verified !== undefined) {
        whereConditions.push(`is_verified = $${paramCount}`);
        values.push(params.is_verified);
        paramCount++;
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      // Build ORDER BY clause
      const sortBy = params.sort_by || 'created_at';
      const sortOrder = params.sort_order || 'desc';
      const orderBy = `ORDER BY ${sortBy} ${sortOrder.toUpperCase()}`;

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM users
        ${whereClause}
      `;
      
      const countResult = await db.query(countQuery, values);
      const total = parseInt(countResult.rows[0].total);

      // Get users
      const usersQuery = `
        SELECT id, email, first_name, last_name, avatar_url, is_active, is_verified, created_at, updated_at
        FROM users
        ${whereClause}
        ${orderBy}
        LIMIT $${paramCount} OFFSET $${paramCount + 1}
      `;

      const usersResult = await db.query(usersQuery, [...values, limit, offset]);
      const users = usersResult.rows.map(user => this.formatUserResponse(user));

      const totalPages = Math.ceil(total / limit);

      return {
        data: users,
        pagination: {
          page,
          limit,
          total,
          totalPages
        }
      };
    } catch (error: any) {
      logger.error('Failed to get users', { error: error.message, params });
      throw error;
    }
  }

  /**
   * Create user (internal method for auth-service)
   */
  async createUserInternal(userData: { email: string; first_name: string; last_name: string }): Promise<UserResponse> {
    try {
      // Check if user already exists
      const existingUser = await this.getUserByEmail(userData.email);
      if (existingUser) {
        throw new AppError('User with this email already exists', 409);
      }

      // Create user without password (auth-service handles authentication)
      const query = `
        INSERT INTO users (email, first_name, last_name, password_hash)
        VALUES ($1, $2, $3, '')
        RETURNING id, email, first_name, last_name, avatar_url, is_active, is_verified, created_at, updated_at
      `;
      
      const result = await db.query(query, [
        userData.email,
        userData.first_name,
        userData.last_name
      ]);

      const user = result.rows[0];
      
      logger.info('User created via internal API', { userId: user.id, email: user.email });
      
      return this.formatUserResponse(user);
    } catch (error: any) {
      logger.error('Failed to create user via internal API', { error: error.message, email: userData.email });
      throw error;
    }
  }

  /**
   * Format user response (remove sensitive data)
   */
  private formatUserResponse(user: any): UserResponse {
    return {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      avatar_url: user.avatar_url,
      is_active: user.is_active,
      is_verified: user.is_verified,
      created_at: user.created_at,
      updated_at: user.updated_at
    };
  }
}

export const userService = new UserService();
