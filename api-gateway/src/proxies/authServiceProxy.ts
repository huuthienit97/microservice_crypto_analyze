import { createProxyMiddleware } from 'http-proxy-middleware';
import { config } from '../config';
import { logger, serviceLogger } from '../utils/logger';
import { circuitBreakerManager } from '../utils/circuitBreaker';
import { serviceRegistry } from '../utils/serviceRegistry';

const authServiceConfig = {
  target: config.services.authServiceUrl,
  changeOrigin: true,
  timeout: config.proxy.timeout,
  retryAttempts: config.proxy.retryAttempts,
  onError: (err: Error, req: any, res: any) => {
    logger.error('Auth Service Proxy Error', {
      error: err.message,
      url: req.url,
      method: req.method
    });
    
    res.status(502).json({
      success: false,
      message: 'Auth service temporarily unavailable',
      service: 'auth-service'
    });
  },
  onProxyReq: (proxyReq: any, req: any, res: any) => {
    // Add internal service header for service-to-service communication
    if (req.isInternal) {
      proxyReq.setHeader('X-Internal-Service', req.serviceName || 'api-gateway');
    }
    
    // Ensure JSON body is forwarded to target service when bodyParser has read it
    try {
      const method: string = (req.method || '').toUpperCase();
      const hasBodyMethod = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';
      if (hasBodyMethod && req.body && Object.keys(req.body).length > 0) {
        const bodyData = JSON.stringify(req.body);
        proxyReq.setHeader('Content-Type', 'application/json');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
        try { proxyReq.end(); } catch {}
      }
    } catch (e: any) {
      logger.warn('Failed to forward request body to auth-service', { error: e.message });
    }

    serviceLogger.proxyRequest('auth-service', req.method, req.url, 0, 0);
  },
  onProxyRes: (proxyRes: any, req: any, res: any) => {
    const startTime = req.startTime || Date.now();
    const responseTime = Date.now() - startTime;

    // Strip downstream CORS headers to avoid conflicts; Gateway owns CORS
    try {
      if (proxyRes.headers) {
        delete proxyRes.headers['access-control-allow-origin'];
        delete proxyRes.headers['access-control-allow-credentials'];
        delete proxyRes.headers['access-control-allow-headers'];
        delete proxyRes.headers['access-control-allow-methods'];
        delete proxyRes.headers['vary'];
      }

      // Set Gateway CORS headers based on allowed origins
      const requestOrigin = req.headers.origin as string | undefined;
      const allowedOrigins = Array.isArray(config.cors.origin) ? config.cors.origin : [config.cors.origin];
      if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
        res.setHeader('Access-Control-Allow-Origin', requestOrigin);
        if (config.cors.credentials) {
          res.setHeader('Access-Control-Allow-Credentials', 'true');
        }
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Internal-Service');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      }
    } catch {}

    serviceLogger.proxyRequest('auth-service', req.method, req.url, proxyRes.statusCode, responseTime);
  }
};

// Create circuit breaker for auth service
const authServiceBreaker = circuitBreakerManager.getBreaker('auth-service', {
  timeout: config.circuitBreaker.timeout,
  threshold: config.circuitBreaker.threshold,
  resetTimeout: config.circuitBreaker.resetTimeout
});

// Enhanced proxy with circuit breaker
const authServiceProxy = createProxyMiddleware({
  ...authServiceConfig,
  router: async (req: any) => {
    // Check circuit breaker
    if (authServiceBreaker.isOpen()) {
      throw new Error('Auth service circuit breaker is OPEN');
    }

    // Get service URL from registry
    const service = serviceRegistry.getService('auth-service');
    if (!service) {
      throw new Error('Auth service not found in registry');
    }

    return service.url;
  },
  onError: async (err: Error, req: any, res: any) => {
    logger.error('Auth Service Proxy Error', {
      error: err.message,
      url: req.url,
      method: req.method,
      circuitBreakerState: authServiceBreaker.getState()
    });

    // Check if we should trigger circuit breaker
    if (err.message.includes('ECONNREFUSED') || err.message.includes('ETIMEDOUT')) {
      try {
        await authServiceBreaker.execute(async () => {
          throw new Error('Service unavailable');
        });
      } catch (circuitError) {
        // Circuit breaker triggered
      }
    }

    res.status(502).json({
      success: false,
      message: 'Auth service temporarily unavailable',
      service: 'auth-service',
      error: err.message
    });
  }
});

// Health check for auth service
export const checkAuthServiceHealth = async (): Promise<boolean> => {
  try {
    return await serviceRegistry.isHealthy('auth-service');
  } catch (error) {
    logger.error('Auth service health check failed', { error });
    return false;
  }
};

// Get auth service status
export const getAuthServiceStatus = () => {
  return serviceRegistry.getHealthStatus('auth-service');
};

export default authServiceProxy;
