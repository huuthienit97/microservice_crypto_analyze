import { Request, Response } from 'express';
import { database } from '../utils/database';
import { redis } from '../utils/redis';
import { cacheService } from '../services/cache.service';
import { logger } from '../utils/logger';

export const healthCheck = async (req: Request, res: Response) => {
  try {
    const startTime = Date.now();
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      service: 'rbac-service',
      version: '1.0.0',
      dependencies: {
        database: 'unknown',
        redis: 'unknown'
      },
      metrics: {
        responseTime: 0,
        memoryUsage: process.memoryUsage(),
        cacheStats: await cacheService.getCacheStats()
      }
    };

    // Check database connection
    try {
      const dbStartTime = Date.now();
      await database.query('SELECT NOW()');
      healthStatus.dependencies.database = 'healthy';
      logger.debug('Database health check successful', {
        service: 'rbac-service',
        responseTime: Date.now() - dbStartTime
      });
    } catch (error: any) {
      healthStatus.dependencies.database = 'unhealthy';
      healthStatus.status = 'unhealthy';
      logger.error('Database health check failed', {
        service: 'rbac-service',
        error: error.message
      });
    }

    // Check Redis connection
    try {
      const redisStartTime = Date.now();
      await redis.getClient().ping();
      healthStatus.dependencies.redis = 'healthy';
      logger.debug('Redis health check successful', {
        service: 'rbac-service',
        responseTime: Date.now() - redisStartTime
      });
    } catch (error: any) {
      healthStatus.dependencies.redis = 'unhealthy';
      healthStatus.status = 'unhealthy';
      logger.error('Redis health check failed', {
        service: 'rbac-service',
        error: error.message
      });
    }

    healthStatus.metrics.responseTime = Date.now() - startTime;

    const statusCode = healthStatus.status === 'healthy' ? 200 : 503;
    
    res.status(statusCode).json(healthStatus);
  } catch (error: any) {
    logger.error('Health check error', {
      service: 'rbac-service',
      error: error.message
    });
    
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      service: 'rbac-service',
      error: error.message
    });
  }
};

export const getStats = async (req: Request, res: Response) => {
  try {
    const stats = {
      service: 'rbac-service',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      cache: await cacheService.getCacheStats(),
      database: {
        connected: database.isHealthy()
      },
      redis: {
        connected: redis.isHealthy()
      }
    };

    res.json({
      success: true,
      message: 'Service statistics retrieved successfully',
      data: stats
    });
  } catch (error: any) {
    logger.error('Error getting service stats', {
      error: error.message
    });
    
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve service statistics'
    });
  }
};
