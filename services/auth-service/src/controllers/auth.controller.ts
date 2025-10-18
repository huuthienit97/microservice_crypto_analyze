import { Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { logger } from '../utils/logger';
import { ApiResponse } from '../types';
import { asyncHandler } from '../middleware/errorHandler.middleware';

export class AuthController {
  /**
   * Register a new user
   */
  register = asyncHandler(async (req: Request, res: Response) => {
    const registerData = req.body;
    const ipAddress = req.ip;
    const userAgent = req.get('User-Agent');
    
    const authResponse = await authService.register(registerData, ipAddress, userAgent);
    
    logger.info('User registered via API', { 
      userId: authResponse.user.id, 
      email: authResponse.user.email 
    });
    
    const response: ApiResponse = {
      success: true,
      data: authResponse,
      message: 'User registered successfully'
    };
    
    res.status(201).json(response);
  });

  /**
   * Login user
   */
  login = asyncHandler(async (req: Request, res: Response) => {
    const loginData = req.body;
    const ipAddress = req.ip;
    const userAgent = req.get('User-Agent');
    
    const authResponse = await authService.login(loginData, ipAddress, userAgent);
    
    logger.info('User logged in via API', { 
      userId: authResponse.user.id, 
      email: authResponse.user.email 
    });
    
    const response: ApiResponse = {
      success: true,
      data: authResponse,
      message: 'Login successful'
    };
    
    res.json(response);
  });

  /**
   * Logout user
   */
  logout = asyncHandler(async (req: Request, res: Response) => {
    const logoutData = req.body;
    
    await authService.logout(logoutData);
    
    logger.info('User logged out via API');
    
    const response: ApiResponse = {
      success: true,
      message: 'Logout successful'
    };
    
    res.json(response);
  });

  /**
   * Refresh access token
   */
  refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const refreshData = req.body;
    
    const tokenResponse = await authService.refreshToken(refreshData);
    
    logger.info('Token refreshed via API');
    
    const response: ApiResponse = {
      success: true,
      data: tokenResponse,
      message: 'Token refreshed successfully'
    };
    
    res.json(response);
  });

  /**
   * Verify access token
   */
  verifyToken = asyncHandler(async (req: Request, res: Response) => {
    const verifyData = req.body;
    
    const verificationResult = await authService.verifyToken(verifyData);
    
    const response: ApiResponse = {
      success: true,
      data: verificationResult,
      message: verificationResult.valid ? 'Token is valid' : 'Token is invalid'
    };
    
    res.json(response);
  });

  /**
   * Get current authenticated user
   */
  getCurrentUser = asyncHandler(async (req: Request, res: Response) => {
    // User is already attached to request by auth middleware
    const user = req.user;
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }
    
    const response: ApiResponse = {
      success: true,
      data: user,
      message: 'User retrieved successfully'
    };
    
    return res.json(response);
  });

  /**
   * Get authentication statistics
   */
  getAuthStats = asyncHandler(async (req: Request, res: Response) => {
    const { db } = await import('../utils/database');
    const query = 'SELECT * FROM auth_stats';
    const result = await db.query(query);
    
    const stats = result.rows[0];
    
    const response: ApiResponse = {
      success: true,
      data: stats,
      message: 'Authentication statistics retrieved successfully'
    };
    
    res.json(response);
  });

  /**
   * Get login history for current user
   */
  getLoginHistory = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    const { db } = await import('../utils/database');
    const query = `
      SELECT id, email, ip_address, user_agent, login_successful, failure_reason, created_at
      FROM login_history 
      WHERE user_id = $1 
      ORDER BY created_at DESC 
      LIMIT 50
    `;
    
    const result = await db.query(query, [userId]);
    
    const response: ApiResponse = {
      success: true,
      data: result.rows,
      message: 'Login history retrieved successfully'
    };
    
    return res.json(response);
  });

  /**
   * Revoke all user sessions
   */
  revokeAllSessions = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'User not authenticated'
      });
    }

    const { tokenService } = await import('../services/token.service');
    const { SessionManager } = await import('../utils/redis');
    
    // Revoke all refresh tokens
    await tokenService.revokeAllUserTokens(userId);
    
    // Clear all sessions
    await SessionManager.clearUserSessions(userId);
    
    logger.info('All user sessions revoked', { userId });
    
    const response: ApiResponse = {
      success: true,
      message: 'All sessions revoked successfully'
    };
    
    return res.json(response);
  });

  /**
   * Verify email address
   */
  verifyEmail = asyncHandler(async (req: Request, res: Response) => {
    const { token } = req.body;
    
    const result = await authService.verifyEmail(token);
    
    logger.info('Email verified via API', { 
      userId: result.userId, 
      email: result.email 
    });
    
    const response: ApiResponse = {
      success: true,
      data: result,
      message: 'Email verified successfully'
    };
    
    res.status(200).json(response);
  });
}

export const authController = new AuthController();
