import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { db } from '../utils/database';
import { SessionManager } from '../utils/redis';
import { config } from '../config';
import { logger, authLogger } from '../utils/logger';
import { 
  AccessTokenPayload, 
  RefreshTokenPayload, 
  AuthResponse 
} from '../types';
import { AppError } from '../middleware/errorHandler.middleware';

export class TokenService {
  /**
   * Generate access token
   */
  async generateAccessToken(userId: string, email: string): Promise<string> {
    try {
      const payload: Omit<AccessTokenPayload, 'iat' | 'exp'> = {
        user_id: userId,
        email,
        type: 'access',
      };

      const token = jwt.sign(payload, config.jwt.accessSecret, {
        expiresIn: config.jwt.accessExpiry,
      } as jwt.SignOptions);

      authLogger.tokenGenerated(userId, 'access');
      return token;
    } catch (error: any) {
      logger.error('Failed to generate access token', { 
        error: error.message, 
        userId 
      });
      throw new AppError('Token generation failed', 500);
    }
  }

  /**
   * Generate refresh token and store in database
   */
  async generateRefreshToken(userId: string, email: string): Promise<string> {
    try {
      // Generate random token
      const tokenValue = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(tokenValue).digest('hex');
      
      // Calculate expiry date
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

      // Store in database
      const query = `
        INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
        VALUES ($1, $2, $3)
        RETURNING id
      `;
      
      const result = await db.query(query, [userId, tokenHash, expiresAt]);
      const tokenId = result.rows[0].id;

      // Create JWT with token ID
      const payload: Omit<RefreshTokenPayload, 'iat' | 'exp'> = {
        user_id: userId,
        email,
        type: 'refresh',
        token_id: tokenId,
      };

      const token = jwt.sign(payload, config.jwt.refreshSecret, {
        expiresIn: config.jwt.refreshExpiry,
      } as jwt.SignOptions);

      authLogger.tokenGenerated(userId, 'refresh');
      return token;
    } catch (error: any) {
      logger.error('Failed to generate refresh token', { 
        error: error.message, 
        userId 
      });
      throw new AppError('Token generation failed', 500);
    }
  }

  /**
   * Generate both access and refresh tokens
   */
  async generateTokenPair(userId: string, email: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const [accessToken, refreshToken] = await Promise.all([
        this.generateAccessToken(userId, email),
        this.generateRefreshToken(userId, email),
      ]);

      return { accessToken, refreshToken };
    } catch (error: any) {
      logger.error('Failed to generate token pair', { 
        error: error.message, 
        userId 
      });
      throw error;
    }
  }

  /**
   * Verify access token
   */
  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    try {
      const decoded = jwt.verify(token, config.jwt.accessSecret) as AccessTokenPayload;
      
      if (decoded.type !== 'access') {
        throw new AppError('Invalid token type', 401);
      }

      // Check if token is blacklisted
      const tokenId = this.extractTokenId(token);
      if (tokenId) {
        const isBlacklisted = await SessionManager.isTokenBlacklisted(tokenId);
        if (isBlacklisted) {
          throw new AppError('Token has been revoked', 401);
        }
      }

      authLogger.tokenVerified(decoded.user_id, 'access', true);
      return decoded;
    } catch (error: any) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new AppError('Invalid token', 401);
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new AppError('Token expired', 401);
      }
      throw error;
    }
  }

  /**
   * Verify refresh token
   */
  async verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
    try {
      const decoded = jwt.verify(token, config.jwt.refreshSecret) as RefreshTokenPayload;
      
      if (decoded.type !== 'refresh') {
        throw new AppError('Invalid token type', 401);
      }

      // Check if token exists in database and is not revoked
      const query = `
        SELECT id, is_revoked, expires_at 
        FROM refresh_tokens 
        WHERE id = $1
      `;
      
      const result = await db.query(query, [decoded.token_id]);
      
      if (result.rows.length === 0) {
        throw new AppError('Refresh token not found', 401);
      }

      const tokenRecord = result.rows[0];
      
      if (tokenRecord.is_revoked) {
        throw new AppError('Refresh token has been revoked', 401);
      }

      if (new Date() > new Date(tokenRecord.expires_at)) {
        throw new AppError('Refresh token expired', 401);
      }

      // Update last used timestamp
      await this.updateRefreshTokenUsage(decoded.token_id);

      authLogger.tokenVerified(decoded.user_id, 'refresh', true);
      return decoded;
    } catch (error: any) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new AppError('Invalid token', 401);
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new AppError('Token expired', 401);
      }
      throw error;
    }
  }

  /**
   * Revoke refresh token
   */
  async revokeRefreshToken(tokenId: string): Promise<void> {
    try {
      const query = `
        UPDATE refresh_tokens 
        SET is_revoked = true 
        WHERE id = $1
      `;
      
      await db.query(query, [tokenId]);
      
      logger.info('Refresh token revoked', { tokenId });
    } catch (error: any) {
      logger.error('Failed to revoke refresh token', { 
        error: error.message, 
        tokenId 
      });
      throw new AppError('Token revocation failed', 500);
    }
  }

  /**
   * Revoke all refresh tokens for a user
   */
  async revokeAllUserTokens(userId: string): Promise<void> {
    try {
      const query = `
        UPDATE refresh_tokens 
        SET is_revoked = true 
        WHERE user_id = $1 AND is_revoked = false
      `;
      
      const result = await db.query(query, [userId]);
      
      logger.info('All user tokens revoked', { 
        userId, 
        revokedCount: result.rowCount 
      });
    } catch (error: any) {
      logger.error('Failed to revoke all user tokens', { 
        error: error.message, 
        userId 
      });
      throw new AppError('Token revocation failed', 500);
    }
  }

  /**
   * Blacklist access token
   */
  async blacklistAccessToken(token: string): Promise<void> {
    try {
      const tokenId = this.extractTokenId(token);
      if (!tokenId) {
        return;
      }

      // Get token expiry time
      const decoded = jwt.decode(token) as AccessTokenPayload;
      const expiresIn = decoded.exp - Math.floor(Date.now() / 1000);
      
      if (expiresIn > 0) {
        await SessionManager.blacklistToken(tokenId, expiresIn);
        logger.info('Access token blacklisted', { tokenId, expiresIn });
      }
    } catch (error: any) {
      logger.error('Failed to blacklist access token', { 
        error: error.message 
      });
      // Don't throw error as this is not critical
    }
  }

  /**
   * Update refresh token usage timestamp
   */
  private async updateRefreshTokenUsage(tokenId: string): Promise<void> {
    try {
      const query = `
        UPDATE refresh_tokens 
        SET last_used_at = CURRENT_TIMESTAMP 
        WHERE id = $1
      `;
      
      await db.query(query, [tokenId]);
    } catch (error: any) {
      logger.error('Failed to update refresh token usage', { 
        error: error.message, 
        tokenId 
      });
    }
  }

  /**
   * Extract token ID from JWT (for blacklisting)
   */
  private extractTokenId(token: string): string | null {
    try {
      const decoded = jwt.decode(token) as any;
      return decoded?.jti || null;
    } catch {
      return null;
    }
  }

  /**
   * Clean up expired tokens
   */
  async cleanupExpiredTokens(): Promise<number> {
    try {
      const query = `
        DELETE FROM refresh_tokens 
        WHERE expires_at < CURRENT_TIMESTAMP
      `;
      
      const result = await db.query(query);
      
      logger.info('Expired tokens cleaned up', { 
        deletedCount: result.rowCount 
      });
      
      return result.rowCount || 0;
    } catch (error: any) {
      logger.error('Failed to cleanup expired tokens', { 
        error: error.message 
      });
      return 0;
    }
  }
}

export const tokenService = new TokenService();
