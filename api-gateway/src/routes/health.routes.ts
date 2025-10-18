import { Router, Request, Response } from 'express';
import { serviceRegistry } from '../utils/serviceRegistry';
import { circuitBreakerManager } from '../utils/circuitBreaker';
import { logger, healthLogger } from '../utils/logger';
import { HealthCheckResponse } from '../types';

const router = Router();

// Gateway health check
router.get('/', async (req: Request, res: Response) => {
  try {
    const startTime = Date.now();
    
    // Check all services health
    const serviceStatuses = await serviceRegistry.checkAllServices();
    const healthyServices = serviceStatuses.filter(s => s.status === 'healthy');
    const unhealthyServices = serviceStatuses.filter(s => s.status === 'unhealthy');
    
    const isHealthy = unhealthyServices.length === 0;
    const responseTime = Date.now() - startTime;
    
    const healthResponse: HealthCheckResponse = {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: serviceStatuses,
      memory: {
        used: process.memoryUsage().heapUsed,
        free: process.memoryUsage().heapTotal - process.memoryUsage().heapUsed,
        total: process.memoryUsage().heapTotal
      }
    };

    healthLogger.gatewayHealthCheck(healthResponse.status, serviceStatuses);

    res.status(isHealthy ? 200 : 503).json(healthResponse);
  } catch (error: any) {
    logger.error('Health check failed', { error: error.message });
    
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: [],
      memory: {
        used: process.memoryUsage().heapUsed,
        free: process.memoryUsage().heapTotal - process.memoryUsage().heapUsed,
        total: process.memoryUsage().heapTotal
      },
      error: error.message
    });
  }
});

// Service-specific health check
router.get('/services/:serviceName', async (req: Request, res: Response) => {
  try {
    const { serviceName } = req.params;
    const isHealthy = await serviceRegistry.isHealthy(serviceName);
    const status = serviceRegistry.getHealthStatus(serviceName);
    
    res.status(isHealthy ? 200 : 503).json({
      service: serviceName,
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      ...status
    });
  } catch (error: any) {
    logger.error('Service health check failed', { 
      service: req.params.serviceName, 
      error: error.message 
    });
    
    res.status(503).json({
      service: req.params.serviceName,
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
});

// Circuit breaker status
router.get('/circuit-breakers', (req: Request, res: Response) => {
  try {
    const circuitBreakerStates = circuitBreakerManager.getAllStates();
    
    res.json({
      circuitBreakers: circuitBreakerStates,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    logger.error('Circuit breaker status check failed', { error: error.message });
    
    res.status(500).json({
      success: false,
      message: 'Failed to get circuit breaker status',
      error: error.message
    });
  }
});

// Service registry status
router.get('/services', (req: Request, res: Response) => {
  try {
    const services = serviceRegistry.getAllServices();
    const healthStatuses = serviceRegistry.getAllHealthStatuses();
    
    res.json({
      services: services.map(service => ({
        ...service,
        health: healthStatuses.find(h => h.name === service.name)
      })),
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    logger.error('Service registry status check failed', { error: error.message });
    
    res.status(500).json({
      success: false,
      message: 'Failed to get service registry status',
      error: error.message
    });
  }
});

// Gateway metrics
router.get('/metrics', (req: Request, res: Response) => {
  try {
    const memUsage = process.memoryUsage();
    const uptime = process.uptime();
    
    res.json({
      uptime: {
        seconds: uptime,
        formatted: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m ${Math.floor(uptime % 60)}s`
      },
      memory: {
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + 'MB',
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + 'MB',
        external: Math.round(memUsage.external / 1024 / 1024) + 'MB',
        rss: Math.round(memUsage.rss / 1024 / 1024) + 'MB'
      },
      process: {
        pid: process.pid,
        platform: process.platform,
        nodeVersion: process.version,
        uptime: process.uptime()
      },
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    logger.error('Metrics check failed', { error: error.message });
    
    res.status(500).json({
      success: false,
      message: 'Failed to get metrics',
      error: error.message
    });
  }
});

export default router;
