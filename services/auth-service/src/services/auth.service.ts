import { db } from '../utils/database';
import { SessionManager } from '../utils/redis';
import { tokenService } from './token.service';
import { hashPassword, comparePassword, validatePasswordStrength } from '../utils/hashPassword';
import { logger, authLogger } from '../utils/logger';
import { AppError } from '../middleware/errorHandler.middleware';
import { 
  LoginRequest, 
  RegisterRequest, 
  AuthResponse, 
  RefreshTokenRequest,
  VerifyTokenRequest,
  LogoutRequest,
  AuthCredentials,
  LoginHistory
} from '../types';
import axios from 'axios';
import { config } from '../config';

export class AuthService {
  /**
   * Register a new user
   */
  async register(registerData: RegisterRequest, ipAddress?: string, userAgent?: string): Promise<AuthResponse> {
    try {
      // Validate password strength
      const passwordValidation = validatePasswordStrength(registerData.password);
      if (!passwordValidation.isValid) {
        throw new AppError('Password does not meet requirements', 400);
      }

      // Check if user already exists
      const existingUser = await this.getUserByEmail(registerData.email);
      if (existingUser) {
        throw new AppError('User with this email already exists', 409);
      }

      // Hash password
      const passwordHash = await hashPassword(registerData.password);

      // Create user in user-service
      const userResponse = await this.createUserInUserService({
        email: registerData.email,
        first_name: registerData.first_name,
        last_name: registerData.last_name,
      });

      // Generate verification token
      const verificationToken = require('crypto').randomBytes(32).toString('hex');
      const verificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      // Store auth credentials
      const credentialsQuery = `
        INSERT INTO auth_credentials (user_id, email, password_hash, email_verification_token, email_verification_expires_at)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, user_id, email, is_active, email_verified, created_at, updated_at
      `;
      
      const credentialsResult = await db.query(credentialsQuery, [
        userResponse.id,
        registerData.email,
        passwordHash,
        verificationToken,
        verificationExpires
      ]);

      const credentials = credentialsResult.rows[0];

      // Log registration
      await this.logLoginAttempt(
        userResponse.id,
        registerData.email,
        ipAddress,
        userAgent,
        true
      );

      // Send welcome and verification emails (non-blocking)
      this.sendRegistrationEmails(userResponse.id, registerData.email, registerData.first_name, registerData.last_name)
        .catch(error => {
          logger.error('Failed to send registration emails', { 
            error: error.message, 
            userId: userResponse.id, 
            email: registerData.email 
          });
        });

      // Generate tokens
      const { accessToken, refreshToken } = await tokenService.generateTokenPair(
        userResponse.id,
        registerData.email
      );

      // Create session
      const sessionId = this.generateSessionId();
      await SessionManager.setSession(sessionId, {
        user_id: userResponse.id,
        email: registerData.email,
        access_token: accessToken,
        created_at: Date.now(),
        expires_at: Date.now() + (15 * 60 * 1000), // 15 minutes
      });

      authLogger.userRegistered(userResponse.id, registerData.email);
      authLogger.sessionCreated(userResponse.id, sessionId);

      // Assign default "user" role
      await this.assignDefaultRole(userResponse.id);

      const response: AuthResponse = {
        access_token: accessToken,
        refresh_token: refreshToken,
        user: {
          id: userResponse.id,
          email: userResponse.email,
          first_name: userResponse.first_name,
          last_name: userResponse.last_name,
        },
        expires_in: 15 * 60, // 15 minutes in seconds
      };

      return response;
    } catch (error: any) {
      logger.error('Failed to register user', { 
        error: error.message, 
        email: registerData.email 
      });
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(loginData: LoginRequest, ipAddress?: string, userAgent?: string): Promise<AuthResponse> {
    try {
      // Get user credentials
      const credentials = await this.getCredentialsByEmail(loginData.email);
      if (!credentials) {
        await this.logLoginAttempt(null, loginData.email, ipAddress, userAgent, false, 'User not found');
        throw new AppError('Invalid credentials', 401);
      }

      // Check if user is active
      if (!credentials.is_active) {
        await this.logLoginAttempt(credentials.user_id, loginData.email, ipAddress, userAgent, false, 'Account deactivated');
        throw new AppError('Account is deactivated', 401);
      }

      // Check if email is verified (skip when feature flag enabled)
      if (!credentials.email_verified) {
        if (!config.features?.skipEmailVerification) {
          await this.logLoginAttempt(
            credentials.user_id,
            loginData.email,
            ipAddress,
            userAgent,
            false,
            'Email not verified'
          );
          throw new AppError('Please verify your email before logging in', 403);
        }
      }

      // Verify password
      const isPasswordValid = await comparePassword(loginData.password, credentials.password_hash);
      if (!isPasswordValid) {
        await this.logLoginAttempt(credentials.user_id, loginData.email, ipAddress, userAgent, false, 'Invalid password');
        throw new AppError('Invalid credentials', 401);
      }

      // Get user details from user-service
      const userResponse = await this.getUserFromUserService(credentials.user_id);

      // Log successful login
      await this.logLoginAttempt(credentials.user_id, loginData.email, ipAddress, userAgent, true);

      // Generate tokens
      const { accessToken, refreshToken } = await tokenService.generateTokenPair(
        credentials.user_id,
        loginData.email
      );

      // Create session
      const sessionId = this.generateSessionId();
      await SessionManager.setSession(sessionId, {
        user_id: credentials.user_id,
        email: loginData.email,
        access_token: accessToken,
        created_at: Date.now(),
        expires_at: Date.now() + (15 * 60 * 1000), // 15 minutes
      });

      authLogger.loginAttempt(loginData.email, ipAddress || 'unknown', true);
      authLogger.sessionCreated(credentials.user_id, sessionId);

      const response: AuthResponse = {
        access_token: accessToken,
        refresh_token: refreshToken,
        user: {
          id: userResponse.id,
          email: userResponse.email,
          first_name: userResponse.first_name,
          last_name: userResponse.last_name,
        },
        expires_in: 15 * 60, // 15 minutes in seconds
      };

      return response;
    } catch (error: any) {
      logger.error('Failed to login user', { 
        error: error.message, 
        email: loginData.email 
      });
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout(logoutData: LogoutRequest): Promise<void> {
    try {
      // Verify refresh token
      const refreshTokenPayload = await tokenService.verifyRefreshToken(logoutData.refresh_token);
      
      // Revoke refresh token
      await tokenService.revokeRefreshToken(refreshTokenPayload.token_id);
      
      // Clear all user sessions
      await SessionManager.clearUserSessions(refreshTokenPayload.user_id);
      
      authLogger.sessionDestroyed(refreshTokenPayload.user_id, 'all');
      
      logger.info('User logged out successfully', { 
        userId: refreshTokenPayload.user_id 
      });
    } catch (error: any) {
      logger.error('Failed to logout user', { 
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshData: RefreshTokenRequest): Promise<{ access_token: string; expires_in: number }> {
    try {
      // Verify refresh token
      const refreshTokenPayload = await tokenService.verifyRefreshToken(refreshData.refresh_token);
      
      // Generate new access token
      const accessToken = await tokenService.generateAccessToken(
        refreshTokenPayload.user_id,
        refreshTokenPayload.email
      );

      // Update session with new access token
      const sessions = await SessionManager.getUserSessions(refreshTokenPayload.user_id);
      for (const sessionId of sessions) {
        const sessionData = await SessionManager.getSession(sessionId);
        if (sessionData) {
          sessionData.access_token = accessToken;
          sessionData.expires_at = Date.now() + (15 * 60 * 1000);
          await SessionManager.setSession(sessionId, sessionData);
        }
      }

      return {
        access_token: accessToken,
        expires_in: 15 * 60, // 15 minutes in seconds
      };
    } catch (error: any) {
      logger.error('Failed to refresh token', { 
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Verify access token
   */
  async verifyToken(verifyData: VerifyTokenRequest): Promise<{ valid: boolean; user?: any }> {
    try {
      const accessTokenPayload = await tokenService.verifyAccessToken(verifyData.token);
      
      // Get user details
      const user = await this.getUserFromUserService(accessTokenPayload.user_id);
      
      return {
        valid: true,
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
        }
      };
    } catch (error: any) {
      return { valid: false };
    }
  }

  /**
   * Get current user from token
   */
  async getCurrentUser(token: string): Promise<any> {
    try {
      const result = await this.verifyToken({ token });
      if (!result.valid) {
        throw new AppError('Invalid token', 401);
      }
      return result.user;
    } catch (error: any) {
      logger.error('Failed to get current user', { 
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Get user credentials by email
   */
  private async getCredentialsByEmail(email: string): Promise<AuthCredentials | null> {
    try {
      const query = `
        SELECT id,
               user_id,
               email,
               password_hash,
               is_active,
               email_verified,
               email_verification_token,
               email_verification_expires_at,
               created_at,
               updated_at
        FROM auth_credentials 
        WHERE email = $1
      `;
      
      const result = await db.query(query, [email]);
      
      if (result.rows.length === 0) {
        return null;
      }

      return result.rows[0];
    } catch (error: any) {
      logger.error('Failed to get credentials by email', { 
        error: error.message, 
        email 
      });
      throw error;
    }
  }

  /**
   * Get user by email (from auth_credentials)
   */
  private async getUserByEmail(email: string): Promise<AuthCredentials | null> {
    return this.getCredentialsByEmail(email);
  }

  /**
   * Create user in user-service
   */
  private async createUserInUserService(userData: any): Promise<any> {
    try {
      const response = await axios.post(
        `${config.services.apiGatewayUrl}/api/users/internal/create`,
        userData,
        {
          headers: {
            'X-Internal-Service': 'auth-service',
            'Authorization': `Bearer ${config.services.internalApiSecret}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data.data;
    } catch (error: any) {
      logger.error('Failed to create user in user-service', { 
        error: error.message,
        userData 
      });
      throw new AppError('User creation failed', 500);
    }
  }

  /**
   * Get user from user-service
   */
  private async getUserFromUserService(userId: string): Promise<any> {
    try {
      const response = await axios.get(
        `${config.services.apiGatewayUrl}/api/users/${userId}`,
        {
          headers: {
            'X-Internal-Service': 'auth-service',
            'Authorization': `Bearer ${config.services.internalApiSecret}`,
          },
        }
      );

      return response.data.data;
    } catch (error: any) {
      logger.error('Failed to get user from user-service', { 
        error: error.message,
        userId 
      });
      throw new AppError('User retrieval failed', 500);
    }
  }

  /**
   * Log login attempt
   */
  private async logLoginAttempt(
    userId: string | null,
    email: string,
    ipAddress?: string,
    userAgent?: string,
    successful: boolean = false,
    failureReason?: string
  ): Promise<void> {
    try {
      const query = `
        INSERT INTO login_history (user_id, email, ip_address, user_agent, login_successful, failure_reason)
        VALUES ($1, $2, $3, $4, $5, $6)
      `;
      
      await db.query(query, [userId, email, ipAddress, userAgent, successful, failureReason]);
    } catch (error: any) {
      logger.error('Failed to log login attempt', { 
        error: error.message,
        userId,
        email 
      });
    }
  }

  /**
   * Send registration emails (welcome + verification)
   */
  private async sendRegistrationEmails(
    userId: string, 
    email: string, 
    firstName: string, 
    lastName: string
  ): Promise<void> {
    try {
      // Get verification token from database
      const tokenQuery = `
        SELECT email_verification_token 
        FROM auth_credentials 
        WHERE user_id = $1
      `;
      const tokenResult = await db.query(tokenQuery, [userId]);
      const verificationToken = tokenResult.rows[0].email_verification_token;
      
      // Call email service webhook through API Gateway
      const response = await axios.post(
        `${config.services.apiGatewayUrl}/api/emails/webhooks/user-registered`,
        {
          user_id: userId,
          email: email,
          first_name: firstName,
          last_name: lastName,
          verification_token: verificationToken
        },
        {
          headers: {
            'X-Internal-Service': 'auth-service',
            'Authorization': `Bearer ${config.services.internalApiSecret}`,
            'Content-Type': 'application/json',
          },
          timeout: 5000 // 5 second timeout
        }
      );

      logger.info('Registration emails sent successfully', { 
        userId, 
        email, 
        response: response.data 
      });
    } catch (error: any) {
      logger.error('Failed to send registration emails', { 
        error: error.message, 
        userId, 
        email 
      });
      // Don't throw error - this is non-blocking
    }
  }

  /**
   * Verify email address
   */
  async verifyEmail(token: string): Promise<{ userId: string; email: string }> {
    try {
      // Find user by verification token
      const query = `
        SELECT user_id, email, email_verification_expires_at
        FROM auth_credentials 
        WHERE email_verification_token = $1 AND email_verified = false
      `;
      
      const result = await db.query(query, [token]);
      
      if (result.rows.length === 0) {
        throw new AppError('Invalid or expired verification token', 400);
      }
      
      const user = result.rows[0];
      
      // Check if token is expired
      if (new Date() > new Date(user.email_verification_expires_at)) {
        throw new AppError('Verification token has expired', 400);
      }
      
      // Update email as verified
      const updateQuery = `
        UPDATE auth_credentials 
        SET email_verified = true, 
            email_verification_token = NULL,
            email_verification_expires_at = NULL
        WHERE user_id = $1
      `;
      
      await db.query(updateQuery, [user.user_id]);
      
      logger.info('Email verified successfully', { 
        userId: user.user_id, 
        email: user.email 
      });
      
      return {
        userId: user.user_id,
        email: user.email
      };
    } catch (error: any) {
      logger.error('Failed to verify email', { 
        error: error.message, 
        token 
      });
      throw error;
    }
  }

  /**
   * Generate session ID
   */
  private generateSessionId(): string {
    return require('crypto').randomBytes(32).toString('hex');
  }

  /**
   * Assign default "user" role to new user
   */
  private async assignDefaultRole(userId: string): Promise<void> {
    try {
      // Get "user" role ID from RBAC service
      const rolesResponse = await axios.get(
        `${config.services.apiGatewayUrl}/api/rbac/roles/internal`,
        {
          headers: {
            'X-Internal-Service': 'auth-service',
            'Authorization': `Bearer ${config.services.internalApiSecret}`
          }
        }
      );
      
      const userRole = rolesResponse.data.data.find((r: any) => r.name === 'user');
      if (!userRole) {
        logger.error('Default user role not found');
        return;
      }

      // Assign role to user
      await axios.post(
        `${config.services.apiGatewayUrl}/api/rbac/internal/users/${userId}/roles`,
        {
          roleId: userRole.id,
          assignedBy: userId // Self-assigned during registration
        },
        {
          headers: {
            'X-Internal-Service': 'auth-service',
            'Authorization': `Bearer ${config.services.internalApiSecret}`
          }
        }
      );
      
      logger.info('Default role assigned', { userId, role: 'user' });
    } catch (error: any) {
      logger.error('Failed to assign default role', { userId, error: error.message });
    }
  }
}

export const authService = new AuthService();
