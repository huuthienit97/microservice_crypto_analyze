import { redis } from '../utils/redis';
import { config } from '../config';
import { logger } from '../utils/logger';
import { Permission, CacheStats } from '../types';

class CacheService {
  private cacheStats = {
    hits: 0,
    misses: 0,
    total: 0
  };

  private getCacheKey(userId: string): string {
    return `rbac:permissions:${userId}`;
  }

  async getCachedPermissions(userId: string): Promise<Permission[] | null> {
    try {
      const cacheKey = this.getCacheKey(userId);
      const cachedData = await redis.get(cacheKey);
      
      if (cachedData) {
        this.cacheStats.hits++;
        this.cacheStats.total++;
        logger.debug('Cache hit for user permissions', { userId, cacheKey });
        return JSON.parse(cachedData);
      }
      
      this.cacheStats.misses++;
      this.cacheStats.total++;
      logger.debug('Cache miss for user permissions', { userId, cacheKey });
      return null;
    } catch (error: any) {
      logger.error('Error getting cached permissions', { 
        error: error.message, 
        userId 
      });
      return null;
    }
  }

  async setCachedPermissions(userId: string, permissions: Permission[], ttl?: number): Promise<boolean> {
    try {
      const cacheKey = this.getCacheKey(userId);
      const cacheTTL = ttl || config.cache.permissionsTTL;
      const success = await redis.set(cacheKey, JSON.stringify(permissions), cacheTTL);
      
      if (success) {
        logger.debug('Permissions cached successfully', { 
          userId, 
          cacheKey, 
          ttl: cacheTTL,
          permissionCount: permissions.length 
        });
      }
      
      return success;
    } catch (error: any) {
      logger.error('Error caching permissions', { 
        error: error.message, 
        userId 
      });
      return false;
    }
  }

  async invalidateUserPermissions(userId: string): Promise<boolean> {
    try {
      const cacheKey = this.getCacheKey(userId);
      const success = await redis.del(cacheKey);
      
      if (success) {
        logger.info('User permissions cache invalidated', { userId, cacheKey });
      }
      
      return success;
    } catch (error: any) {
      logger.error('Error invalidating user permissions cache', { 
        error: error.message, 
        userId 
      });
      return false;
    }
  }

  async invalidateAllPermissions(): Promise<boolean> {
    try {
      const pattern = 'rbac:permissions:*';
      const keys = await redis.keys(pattern);
      
      if (keys.length > 0) {
        for (const key of keys) {
          await redis.del(key);
        }
        logger.info('All permissions cache invalidated', { 
          keysCleared: keys.length 
        });
      }
      
      return true;
    } catch (error: any) {
      logger.error('Error invalidating all permissions cache', { 
        error: error.message 
      });
      return false;
    }
  }

  async getCacheStats(): Promise<CacheStats> {
    const hitRate = this.cacheStats.total > 0 
      ? (this.cacheStats.hits / this.cacheStats.total) * 100 
      : 0;

    return {
      hits: this.cacheStats.hits,
      misses: this.cacheStats.misses,
      total: this.cacheStats.total,
      hitRate: Math.round(hitRate * 100) / 100
    };
  }

  async resetCacheStats(): Promise<void> {
    this.cacheStats = {
      hits: 0,
      misses: 0,
      total: 0
    };
    logger.info('Cache statistics reset');
  }

  async isPermissionCached(userId: string): Promise<boolean> {
    try {
      const cacheKey = this.getCacheKey(userId);
      return await redis.exists(cacheKey);
    } catch (error: any) {
      logger.error('Error checking if permission is cached', { 
        error: error.message, 
        userId 
      });
      return false;
    }
  }

  async getCacheTTL(userId: string): Promise<number> {
    try {
      const cacheKey = this.getCacheKey(userId);
      const client = redis.getClient();
      return await client.ttl(cacheKey);
    } catch (error: any) {
      logger.error('Error getting cache TTL', { 
        error: error.message, 
        userId 
      });
      return -1;
    }
  }
}

export const cacheService = new CacheService();
