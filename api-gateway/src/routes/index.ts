import { Router } from 'express';
import { authenticateInternalService, logInternalCommunication } from '../middleware/internalAuth.middleware';
import { optionalAuth } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/rbac.middleware';
import { requirePermissionOrInternal } from '../middleware/rbacOrInternal.middleware';
import { requestTiming, requestLogging, responseLogging } from '../middleware/logger.middleware';

// Import service proxies
import authServiceProxy from '../proxies/authServiceProxy';
import userServiceProxy from '../proxies/userServiceProxy';
import emailServiceProxy from '../proxies/emailServiceProxy';
import { rbacServiceProxy } from '../proxies/rbacServiceProxy';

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

// Health check routes (require services:monitor permission, but allow internal bypass)
router.use('/health', requirePermissionOrInternal('services:monitor'), healthRoutes);

// API Documentation routes (no authentication required)
router.use('/api/docs', docsRoutes);

// Service routing with RBAC protection
// Auth Service Routes: /api/auth/*
// Public routes (no RBAC required)
router.post('/api/auth/register', authServiceProxy);
router.post('/api/auth/login', authServiceProxy);
router.post('/api/auth/logout', authServiceProxy);
router.post('/api/auth/verify-email', authServiceProxy);
router.post('/api/auth/refresh', authServiceProxy);
router.post('/api/auth/verify', authServiceProxy);

// Protected Auth Service Routes (require RBAC)
router.get('/api/auth/me', requirePermission('users:read'), authServiceProxy);
router.get('/api/auth/stats', requirePermission('users:admin'), authServiceProxy);
router.get('/api/auth/login-history', requirePermission('users:read'), authServiceProxy);
router.post('/api/auth/revoke-all-sessions', requirePermission('users:admin'), authServiceProxy);

// User Service Routes: /api/users/*
// Internal routes (no RBAC required)
router.post('/api/users/internal/create', userServiceProxy);
router.get('/api/users/internal/:id', userServiceProxy);

// Public routes (require RBAC, but allow internal bypass)
router.get('/api/users', requirePermissionOrInternal('users:read'), userServiceProxy);
router.get('/api/users/stats', requirePermissionOrInternal('users:admin'), userServiceProxy);
router.get('/api/users/:id', requirePermissionOrInternal('users:read'), userServiceProxy);
router.post('/api/users', requirePermissionOrInternal('users:write'), userServiceProxy);
router.put('/api/users/:id', requirePermissionOrInternal('users:write'), userServiceProxy);
router.delete('/api/users/:id', requirePermissionOrInternal('users:delete'), userServiceProxy);
router.get('/api/users/email/:email', requirePermissionOrInternal('users:read'), userServiceProxy);

// Email Service Routes: /api/emails/*
router.post('/api/emails/send', requirePermission('emails:send'), emailServiceProxy);
router.post('/api/emails/queue', requirePermission('emails:send'), emailServiceProxy);
router.post('/api/emails/verify', requirePermission('emails:send'), emailServiceProxy);
router.post('/api/emails/resend-verification', requirePermission('emails:send'), emailServiceProxy);
router.post('/api/emails/verification', requirePermission('emails:send'), emailServiceProxy);
router.post('/api/emails/welcome', requirePermission('emails:send'), emailServiceProxy);
router.post('/api/emails/password-reset', requirePermission('emails:send'), emailServiceProxy);
router.get('/api/emails/queue/status', requirePermission('emails:read'), emailServiceProxy);
router.post('/api/emails/queue/process', requirePermission('emails:admin'), emailServiceProxy);
router.post('/api/emails/queue/retry', requirePermission('emails:admin'), emailServiceProxy);
router.post('/api/emails/queue/cleanup', requirePermission('emails:admin'), emailServiceProxy);
router.get('/api/emails/logs', requirePermission('emails:read'), emailServiceProxy);

// Webhook routes (no RBAC required - internal only)
router.post('/api/emails/webhooks/user-registered', emailServiceProxy);
router.post('/api/emails/webhooks/password-reset', emailServiceProxy);

// RBAC Service Routes: /api/rbac/*
router.use('/api/rbac', optionalAuth, rbacServiceProxy);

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
      rbac: '/api/rbac',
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
      rbac: {
        base: '/api/rbac',
        description: 'Role-Based Access Control',
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        endpoints: [
          'POST /api/rbac/check - Check user permission',
          'POST /api/rbac/check-multiple - Check multiple permissions',
          'GET /api/rbac/users/:userId/roles - Get user roles',
          'GET /api/rbac/users/:userId/permissions - Get user permissions',
          'POST /api/rbac/users/:userId/roles - Assign role to user',
          'DELETE /api/rbac/users/:userId/roles/:roleId - Remove role from user',
          'GET /api/rbac/roles - List all roles',
          'GET /api/rbac/roles/:id - Get role details',
          'POST /api/rbac/roles - Create role',
          'PUT /api/rbac/roles/:id - Update role',
          'DELETE /api/rbac/roles/:id - Delete role',
          'GET /api/rbac/permissions - List all permissions',
          'GET /api/rbac/permissions/:id - Get permission details',
          'POST /api/rbac/permissions - Create permission',
          'PUT /api/rbac/permissions/:id - Update permission',
          'DELETE /api/rbac/permissions/:id - Delete permission',
          'GET /api/rbac/health - RBAC service health'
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
      rbac: '/api/rbac/*',
      health: '/health/*',
      docs: '/api'
    }
  });
});

export default router;
