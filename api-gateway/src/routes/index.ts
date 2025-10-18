import { Router } from 'express';
import { authenticateInternalService, logInternalCommunication } from '../middleware/internalAuth.middleware';
import { optionalAuth } from '../middleware/auth.middleware';
import { requestTiming, requestLogging, responseLogging } from '../middleware/logger.middleware';

// Import service proxies
import authServiceProxy from '../proxies/authServiceProxy';
import userServiceProxy from '../proxies/userServiceProxy';
import emailServiceProxy from '../proxies/emailServiceProxy';

// Import health routes
import healthRoutes from './health.routes';

// Import docs routes
import docsRoutes from './docs.routes';

const router = Router();

// Apply middleware to all routes
router.use(requestTiming);
router.use(requestLogging);
router.use(responseLogging);
router.use(authenticateInternalService);
router.use(logInternalCommunication);

// Health check routes (no authentication required)
router.use('/health', healthRoutes);

// API Documentation routes (no authentication required)
router.use('/api/docs', docsRoutes);

// Service routing
// Auth Service Routes: /api/auth/*
router.use('/api/auth', optionalAuth, authServiceProxy);

// User Service Routes: /api/users/*
router.use('/api/users', optionalAuth, userServiceProxy);

// Email Service Routes: /api/emails/*
router.use('/api/emails', optionalAuth, emailServiceProxy);

// Root endpoint
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'CryptoAnalyze API Gateway',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    services: {
      auth: '/api/auth',
      users: '/api/users',
      emails: '/api/emails',
      health: '/health'
    }
  });
});

// API documentation endpoint
router.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'CryptoAnalyze API Documentation',
    version: '1.0.0',
    endpoints: {
      auth: {
        base: '/api/auth',
        description: 'Authentication and authorization',
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        endpoints: [
          'POST /api/auth/register - User registration',
          'POST /api/auth/login - User login',
          'POST /api/auth/logout - User logout',
          'POST /api/auth/refresh - Refresh token',
          'GET /api/auth/profile - Get user profile',
          'GET /api/auth/health - Auth service health'
        ]
      },
      users: {
        base: '/api/users',
        description: 'User management',
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        endpoints: [
          'GET /api/users/profile - Get user profile',
          'PUT /api/users/profile - Update user profile',
          'POST /api/users/avatar - Upload avatar',
          'GET /api/users/preferences - Get user preferences',
          'PUT /api/users/preferences - Update preferences',
          'GET /api/users/health - User service health'
        ]
      },
      emails: {
        base: '/api/emails',
        description: 'Email services',
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        endpoints: [
          'POST /api/emails/send - Send email',
          'POST /api/emails/queue - Queue email',
          'GET /api/emails/templates - Get email templates',
          'POST /api/emails/templates - Create template',
          'PUT /api/emails/templates/:id - Update template',
          'DELETE /api/emails/templates/:id - Delete template',
          'GET /api/emails/health - Email service health'
        ]
      },
      health: {
        base: '/health',
        description: 'Health checks and monitoring',
        methods: ['GET'],
        endpoints: [
          'GET /health - Gateway health check',
          'GET /health/services - All services health',
          'GET /health/services/:name - Specific service health',
          'GET /health/circuit-breakers - Circuit breaker status',
          'GET /health/metrics - Gateway metrics'
        ]
      }
    },
    authentication: {
      type: 'Bearer Token',
      header: 'Authorization: Bearer <token>',
      description: 'JWT tokens for external requests, internal service headers for service-to-service communication'
    },
    rateLimiting: {
      window: '15 minutes',
      limit: '100 requests per IP',
      description: 'Rate limiting applied to external requests'
    }
  });
});

// 404 handler for undefined routes
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
    availableRoutes: {
      auth: '/api/auth/*',
      users: '/api/users/*',
      emails: '/api/emails/*',
      health: '/health/*',
      docs: '/api'
    }
  });
});

export default router;
