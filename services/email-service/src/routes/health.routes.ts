import { Router } from 'express';
import { Request, Response } from 'express';
import { db } from '../utils/database';
import { mailer } from '../utils/mailer';
import { queueService } from '../services/queue.service';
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
    const dbHealth = await db.testDatabaseConnection();
    
    // Test SMTP connection
    const smtpHealth = await mailer.testConnection();
    
    // Get queue status
    const queueStatus = await queueService.getQueueStatus();
    
    // Get memory usage
    const memoryUsage = process.memoryUsage();
    const totalMemory = memoryUsage.heapTotal + memoryUsage.external;
    const usedMemory = memoryUsage.heapUsed;
    const freeMemory = totalMemory - usedMemory;
    
    const health: HealthCheckResponse = {
      status: (dbHealth.connected && smtpHealth.connected) ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: {
        connected: dbHealth.connected,
        responseTime: dbHealth.responseTime
      },
      smtp: {
        connected: smtpHealth.connected,
        responseTime: smtpHealth.responseTime
      },
      queue: {
        pending: queueStatus.pending,
        processing: queueStatus.processing,
        failed: queueStatus.failed
      },
      memory: {
        used: usedMemory,
        free: freeMemory,
        total: totalMemory
      }
    };
    
    const statusCode = health.status === 'healthy' ? 200 : 503;
    
    logger.info('Health check performed', {
      status: health.status,
      dbConnected: dbHealth.connected,
      smtpConnected: smtpHealth.connected,
      queuePending: queueStatus.pending
    });
    
    res.status(statusCode).json(health);
  } catch (error: any) {
    logger.error('Health check failed', { error: error.message });
    
    const health: HealthCheckResponse = {
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: {
        connected: false,
        responseTime: 0
      },
      smtp: {
        connected: false,
        responseTime: 0
      },
      queue: {
        pending: 0,
        processing: 0,
        failed: 0
      },
      memory: {
        used: 0,
        free: 0,
        total: 0
      }
    };
    
    res.status(503).json(health);
  }
}));

/**
 * Database health check
 */
router.get('/database', asyncHandler(async (req: Request, res: Response) => {
  const dbHealth = await db.testDatabaseConnection();
  
  res.json({
    success: true,
    data: dbHealth,
    message: dbHealth.connected ? 'Database is healthy' : 'Database connection failed'
  });
}));

/**
 * SMTP health check
 */
router.get('/smtp', asyncHandler(async (req: Request, res: Response) => {
  const smtpHealth = await mailer.testConnection();
  
  res.json({
    success: true,
    data: smtpHealth,
    message: smtpHealth.connected ? 'SMTP is healthy' : 'SMTP connection failed'
  });
}));

/**
 * Queue health check
 */
router.get('/queue', asyncHandler(async (req: Request, res: Response) => {
  const queueStatus = await queueService.getQueueStatus();
  const isProcessing = queueService.isQueueProcessing();
  
  res.json({
    success: true,
    data: {
      ...queueStatus,
      isProcessing
    },
    message: 'Queue status retrieved successfully'
  });
}));

/**
 * Service info
 */
router.get('/info', asyncHandler(async (req: Request, res: Response) => {
  const info = {
    service: 'email-service',
    version: '1.0.0',
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    environment: process.env.NODE_ENV || 'development'
  };
  
  res.json({
    success: true,
    data: info,
    message: 'Service info retrieved successfully'
  });
}));

export default router;
