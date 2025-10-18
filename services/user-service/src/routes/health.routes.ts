import { Router } from 'express';
import { Request, Response } from 'express';
import { db } from '../utils/database';
import { logger } from '../utils/logger';
import { HealthCheckResponse } from '../types';
import { asyncHandler } from '../middleware/errorHandler.middleware';

const router = Router();

/**
 * Health check endpoint
 */
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const startTime = Date.now();
  
  try {
    // Test database connection
    const dbStartTime = Date.now();
    const isDbHealthy = await db.healthCheck();
    const dbResponseTime = Date.now() - dbStartTime;
    
    // Get memory usage
    const memoryUsage = process.memoryUsage();
    const memory = {
      used: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
      free: Math.round((memoryUsage.heapTotal - memoryUsage.heapUsed) / 1024 / 1024), // MB
      total: Math.round(memoryUsage.heapTotal / 1024 / 1024) // MB
    };
    
    // Calculate uptime
    const uptime = Math.floor(process.uptime());
    
    const healthData: HealthCheckResponse = {
      status: isDbHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime,
      database: {
        connected: isDbHealthy,
        responseTime: dbResponseTime
      },
      memory
    };
    
    const statusCode = isDbHealthy ? 200 : 503;
    
    logger.info('Health check performed', { 
      status: healthData.status, 
      dbResponseTime, 
      memory: memory.used 
    });
    
    res.status(statusCode).json({
      success: isDbHealthy,
      data: healthData,
      message: isDbHealthy ? 'Service is healthy' : 'Service is unhealthy'
    });
    
  } catch (error: any) {
    logger.error('Health check failed', { error: error.message });
    
    const healthData: HealthCheckResponse = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      database: {
        connected: false,
        responseTime: Date.now() - startTime
      },
      memory: {
        used: 0,
        free: 0,
        total: 0
      }
    };
    
    res.status(503).json({
      success: false,
      data: healthData,
      message: 'Service is unhealthy'
    });
  }
}));

/**
 * Simple ping endpoint
 */
router.get('/ping', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'pong',
    timestamp: new Date().toISOString()
  });
});

export default router;
