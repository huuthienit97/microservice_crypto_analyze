import Redis from 'ioredis';
import { config } from '../config';
import { logger } from './logger';

// Create Redis client
export const redis = new Redis(config.redis.url, {
  enableReadyCheck: false,
  maxRetriesPerRequest: null,
  lazyConnect: true,
});

// Redis event handlers
redis.on('connect', () => {
  logger.info('Redis client connected');
});

redis.on('ready', () => {
  logger.info('Redis client ready');
});

redis.on('error', (error) => {
  logger.error('Redis client error', { error: error.message });
});

redis.on('close', () => {
  logger.info('Redis client connection closed');
});

// Test Redis connection
export const testRedisConnection = async (): Promise<{ connected: boolean; responseTime: number }> => {
  const start = Date.now();
  
  try {
    await redis.ping();
    const responseTime = Date.now() - start;
    logger.info('Redis connection successful', { responseTime });
    
    return { connected: true, responseTime };
  } catch (error: any) {
    const responseTime = Date.now() - start;
    logger.error('Redis connection failed', { 
      error: error.message, 
      responseTime 
    });
    
    return { connected: false, responseTime };
  }
};

// Session management utilities
export class SessionManager {
  private static readonly SESSION_PREFIX = 'session:';
  private static readonly ACCESS_TOKEN_PREFIX = 'access_token:';
  private static readonly SESSION_TTL = 15 * 60; // 15 minutes in seconds

  /**
   * Store session data in Redis
   */
  static async setSession(sessionId: string, sessionData: any, ttl: number = this.SESSION_TTL): Promise<void> {
    try {
      const key = `${this.SESSION_PREFIX}${sessionId}`;
      await redis.setex(key, ttl, JSON.stringify(sessionData));
      logger.debug('Session stored', { sessionId, ttl });
    } catch (error: any) {
      logger.error('Failed to store session', { error: error.message, sessionId });
      throw error;
    }
  }

  /**
   * Get session data from Redis
   */
  static async getSession(sessionId: string): Promise<any | null> {
    try {
      const key = `${this.SESSION_PREFIX}${sessionId}`;
      const data = await redis.get(key);
      
      if (!data) {
        return null;
      }
      
      return JSON.parse(data);
    } catch (error: any) {
      logger.error('Failed to get session', { error: error.message, sessionId });
      return null;
    }
  }

  /**
   * Delete session from Redis
   */
  static async deleteSession(sessionId: string): Promise<void> {
    try {
      const key = `${this.SESSION_PREFIX}${sessionId}`;
      await redis.del(key);
      logger.debug('Session deleted', { sessionId });
    } catch (error: any) {
      logger.error('Failed to delete session', { error: error.message, sessionId });
      throw error;
    }
  }

  /**
   * Store access token in Redis for blacklisting
   */
  static async blacklistToken(tokenId: string, ttl: number): Promise<void> {
    try {
      const key = `${this.ACCESS_TOKEN_PREFIX}${tokenId}`;
      await redis.setex(key, ttl, 'blacklisted');
      logger.debug('Token blacklisted', { tokenId, ttl });
    } catch (error: any) {
      logger.error('Failed to blacklist token', { error: error.message, tokenId });
      throw error;
    }
  }

  /**
   * Check if token is blacklisted
   */
  static async isTokenBlacklisted(tokenId: string): Promise<boolean> {
    try {
      const key = `${this.ACCESS_TOKEN_PREFIX}${tokenId}`;
      const result = await redis.get(key);
      return result === 'blacklisted';
    } catch (error: any) {
      logger.error('Failed to check token blacklist', { error: error.message, tokenId });
      return false;
    }
  }

  /**
   * Extend session TTL
   */
  static async extendSession(sessionId: string, ttl: number = this.SESSION_TTL): Promise<void> {
    try {
      const key = `${this.SESSION_PREFIX}${sessionId}`;
      await redis.expire(key, ttl);
      logger.debug('Session extended', { sessionId, ttl });
    } catch (error: any) {
      logger.error('Failed to extend session', { error: error.message, sessionId });
      throw error;
    }
  }

  /**
   * Get all active sessions for a user
   */
  static async getUserSessions(userId: string): Promise<string[]> {
    try {
      const pattern = `${this.SESSION_PREFIX}*`;
      const keys = await redis.keys(pattern);
      const sessions: string[] = [];
      
      for (const key of keys) {
        const data = await redis.get(key);
        if (data) {
          const sessionData = JSON.parse(data);
          if (sessionData.user_id === userId) {
            sessions.push(key.replace(this.SESSION_PREFIX, ''));
          }
        }
      }
      
      return sessions;
    } catch (error: any) {
      logger.error('Failed to get user sessions', { error: error.message, userId });
      return [];
    }
  }

  /**
   * Clear all sessions for a user
   */
  static async clearUserSessions(userId: string): Promise<void> {
    try {
      const sessions = await this.getUserSessions(userId);
      
      for (const sessionId of sessions) {
        await this.deleteSession(sessionId);
      }
      
      logger.info('All user sessions cleared', { userId, sessionCount: sessions.length });
    } catch (error: any) {
      logger.error('Failed to clear user sessions', { error: error.message, userId });
      throw error;
    }
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Closing Redis connection...');
  redis.disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Closing Redis connection...');
  redis.disconnect();
  process.exit(0);
});
