import { Router, Request, Response } from 'express';
import { testDatabaseConnection } from '../utils/database';
import { testRedisConnection } from '../utils/redis';
import { HealthCheckResponse } from '../types';
import { asyncHandler } from '../middleware/errorHandler.middleware';

const router = Router();

/**
 * Health check endpoint
 */
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const startTime = Date.now();
  
  // Test database connection
  const dbHealth = await testDatabaseConnection();
  
  // Test Redis connection
  const redisHealth = await testRedisConnection();
  
  // Get memory usage
  const memoryUsage = process.memoryUsage();
  const memory = {
    used: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
    free: Math.round((memoryUsage.heapTotal - memoryUsage.heapUsed) / 1024 / 1024), // MB
    total: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
  };
  
  // Determine overall health
  const isHealthy = dbHealth.connected && redisHealth.connected;
  const status = isHealthy ? 'healthy' : 'unhealthy';
  
  const healthResponse: HealthCheckResponse = {
    status,
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    database: {
      connected: dbHealth.connected,
      responseTime: dbHealth.responseTime,
    },
    redis: {
      connected: redisHealth.connected,
      responseTime: redisHealth.responseTime,
    },
    memory,
  };
  
  const statusCode = isHealthy ? 200 : 503;
  res.status(statusCode).json(healthResponse);
}));

/**
 * Database health check
 */
router.get('/database', asyncHandler(async (req: Request, res: Response) => {
  const dbHealth = await testDatabaseConnection();
  
  res.status(dbHealth.connected ? 200 : 503).json({
    success: dbHealth.connected,
    data: dbHealth,
    message: dbHealth.connected ? 'Database is healthy' : 'Database is unhealthy'
  });
}));

/**
 * Redis health check
 */
router.get('/redis', asyncHandler(async (req: Request, res: Response) => {
  const redisHealth = await testRedisConnection();
  
  res.status(redisHealth.connected ? 200 : 503).json({
    success: redisHealth.connected,
    data: redisHealth,
    message: redisHealth.connected ? 'Redis is healthy' : 'Redis is unhealthy'
  });
}));

/**
 * Service info endpoint
 */
router.get('/info', asyncHandler(async (req: Request, res: Response) => {
  const serviceInfo = {
    name: 'auth-service',
    version: '1.0.0',
    description: 'Authentication Service for CryptoAnalyze Microservice Architecture',
    environment: process.env.NODE_ENV || 'development',
    nodeVersion: process.version,
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    endpoints: {
      auth: '/api/auth',
      health: '/health',
      register: 'POST /api/auth/register',
      login: 'POST /api/auth/login',
      logout: 'POST /api/auth/logout',
      refresh: 'POST /api/auth/refresh',
      verify: 'POST /api/auth/verify',
      me: 'GET /api/auth/me',
      stats: 'GET /api/auth/stats',
      loginHistory: 'GET /api/auth/login-history',
      revokeSessions: 'POST /api/auth/revoke-all-sessions'
    }
  };
  
  res.json({
    success: true,
    data: serviceInfo,
    message: 'Service information retrieved successfully'
  });
}));

export default router;
