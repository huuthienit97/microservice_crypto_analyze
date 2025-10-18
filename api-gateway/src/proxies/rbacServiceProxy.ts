import { createProxyMiddleware } from 'http-proxy-middleware';
import { config } from '../config';
import { logger } from '../utils/logger';

export const rbacServiceProxy = createProxyMiddleware({
  target: config.services.rbacServiceUrl,
  changeOrigin: true,
  pathRewrite: {
    '^/api/rbac': '/api/rbac', // Keep the same path
  },
  onProxyReq: (proxyReq, req, res) => {
    // Add internal service headers for service-to-service communication
    if (req.headers['x-internal-service']) {
      proxyReq.setHeader('X-Internal-Service', req.headers['x-internal-service']);
    }
    
    // Add authorization header if present
    if (req.headers.authorization) {
      proxyReq.setHeader('Authorization', req.headers.authorization);
    }

    // Ensure JSON body is forwarded when bodyParser has consumed it
    try {
      const method = (req.method || '').toUpperCase();
      const hasBodyMethod = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';
      if (hasBodyMethod && req.body && Object.keys(req.body).length > 0) {
        const bodyData = JSON.stringify(req.body);
        proxyReq.setHeader('Content-Type', 'application/json');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
        try { proxyReq.end(); } catch {}
      }
    } catch (e) {
      logger.warn('Failed to forward request body to rbac-service', { error: (e as any)?.message });
    }

    // Log the request
    logger.info('RBAC Service Proxy Request', {
      service: 'api-gateway',
      method: req.method,
      url: req.url,
      target: config.services.rbacServiceUrl,
      headers: {
        'X-Internal-Service': req.headers['x-internal-service'],
        'Authorization': req.headers.authorization ? 'Bearer ***' : 'none'
      }
    });
  },
  onProxyRes: (proxyRes, req, res) => {
    // Remove CORS headers from downstream service to let API Gateway handle it
    delete proxyRes.headers['access-control-allow-origin'];
    delete proxyRes.headers['Access-Control-Allow-Origin'];
    delete proxyRes.headers['access-control-allow-methods'];
    delete proxyRes.headers['Access-Control-Allow-Methods'];
    delete proxyRes.headers['access-control-allow-headers'];
    delete proxyRes.headers['Access-Control-Allow-Headers'];
    delete proxyRes.headers['access-control-allow-credentials'];
    delete proxyRes.headers['Access-Control-Allow-Credentials'];

    // Log the response
    logger.debug('RBAC Service Proxy Response', {
      service: 'api-gateway',
      method: req.method,
      url: req.url,
      statusCode: proxyRes.statusCode,
      responseTime: Date.now() - (req as any).startTime
    });
  },
  onError: (err, req, res) => {
    logger.error('RBAC Service Proxy Error', {
      service: 'api-gateway',
      error: err.message,
      method: req.method,
      url: req.url,
      target: config.services.rbacServiceUrl
    });

    res.status(503).json({
      success: false,
      message: 'RBAC Service is temporarily unavailable',
      error: 'Service Unavailable'
    });
  },
  timeout: 60000, // 60 seconds
  proxyTimeout: 60000, // 60 seconds
  followRedirects: true,
  secure: false,
  logLevel: 'silent' // We handle logging ourselves
});
