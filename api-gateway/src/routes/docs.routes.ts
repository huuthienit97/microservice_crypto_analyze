import { Router } from 'express';
import { ApiEndpoint } from '../types';

const router = Router();

// API endpoints definitions
const apiEndpoints: ApiEndpoint[] = [
  // Auth Service Endpoints
  {
    method: 'POST',
    path: '/api/auth/register',
    description: 'Đăng ký tài khoản mới',
    category: 'Authentication',
    service: 'auth-service',
    authenticationRequired: false,
    rateLimited: true,
    parameters: [
      {
        name: 'email',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Email address',
        example: 'user@example.com'
      },
      {
        name: 'password',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Password (min 8 characters)',
        example: 'password123'
      },
      {
        name: 'full_name',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Full name',
        example: 'John Doe'
      }
    ],
    tags: ['public', 'registration']
  },
  {
    method: 'POST',
    path: '/api/auth/login',
    description: 'Đăng nhập',
    category: 'Authentication',
    service: 'auth-service',
    authenticationRequired: false,
    rateLimited: true,
    parameters: [
      {
        name: 'email',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Email address',
        example: 'user@example.com'
      },
      {
        name: 'password',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Password',
        example: 'password123'
      }
    ],
    tags: ['public', 'login']
  },
  {
    method: 'POST',
    path: '/api/auth/logout',
    description: 'Đăng xuất',
    category: 'Authentication',
    service: 'auth-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'refresh_token',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Refresh token',
        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
      }
    ],
    tags: ['public', 'logout']
  },
  {
    method: 'POST',
    path: '/api/auth/verify-email',
    description: 'Xác thực email',
    category: 'Authentication',
    service: 'auth-service',
    authenticationRequired: false,
    rateLimited: true,
    parameters: [
      {
        name: 'token',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Email verification token',
        example: 'abc123def456'
      }
    ],
    tags: ['public', 'verification']
  },
  {
    method: 'POST',
    path: '/api/auth/refresh',
    description: 'Làm mới token',
    category: 'Authentication',
    service: 'auth-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'refresh_token',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Refresh token',
        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
      }
    ],
    tags: ['public', 'token']
  },
  {
    method: 'POST',
    path: '/api/auth/verify',
    description: 'Xác thực token',
    category: 'Authentication',
    service: 'auth-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'token',
        type: 'string',
        required: true,
        in: 'body',
        description: 'JWT token to verify',
        example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
      }
    ],
    tags: ['public', 'verification']
  },
  {
    method: 'GET',
    path: '/api/auth/me',
    description: 'Lấy thông tin user hiện tại',
    category: 'Authentication',
    service: 'auth-service',
    authenticationRequired: true,
    parameters: [],
    tags: ['protected', 'profile']
  },
  {
    method: 'GET',
    path: '/api/auth/stats',
    description: 'Lấy thống kê authentication',
    category: 'Authentication',
    service: 'auth-service',
    authenticationRequired: true,
    parameters: [],
    tags: ['protected', 'analytics']
  },
  {
    method: 'GET',
    path: '/api/auth/login-history',
    description: 'Lấy lịch sử đăng nhập',
    category: 'Authentication',
    service: 'auth-service',
    authenticationRequired: true,
    parameters: [
      {
        name: 'page',
        type: 'number',
        required: false,
        in: 'query',
        description: 'Page number',
        example: 1
      },
      {
        name: 'limit',
        type: 'number',
        required: false,
        in: 'query',
        description: 'Items per page',
        example: 10
      }
    ],
    tags: ['protected', 'history']
  },
  {
    method: 'POST',
    path: '/api/auth/revoke-all-sessions',
    description: 'Thu hồi tất cả sessions',
    category: 'Authentication',
    service: 'auth-service',
    authenticationRequired: true,
    parameters: [],
    tags: ['protected', 'security']
  },

  // User Service Endpoints
  {
    method: 'POST',
    path: '/api/users',
    description: 'Tạo user mới',
    category: 'User Management',
    service: 'user-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'email',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Email address',
        example: 'user@example.com'
      },
      {
        name: 'full_name',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Full name',
        example: 'John Doe'
      },
      {
        name: 'phone',
        type: 'string',
        required: false,
        in: 'body',
        description: 'Phone number',
        example: '+1234567890'
      },
      {
        name: 'address',
        type: 'string',
        required: false,
        in: 'body',
        description: 'Address',
        example: '123 Main St, City, Country'
      }
    ],
    tags: ['public', 'create']
  },
  {
    method: 'GET',
    path: '/api/users',
    description: 'Lấy danh sách users',
    category: 'User Management',
    service: 'user-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'page',
        type: 'number',
        required: false,
        in: 'query',
        description: 'Page number',
        example: 1
      },
      {
        name: 'limit',
        type: 'number',
        required: false,
        in: 'query',
        description: 'Items per page',
        example: 10
      },
      {
        name: 'search',
        type: 'string',
        required: false,
        in: 'query',
        description: 'Search term',
        example: 'john'
      }
    ],
    tags: ['public', 'list']
  },
  {
    method: 'GET',
    path: '/api/users/stats',
    description: 'Lấy thống kê users',
    category: 'User Management',
    service: 'user-service',
    authenticationRequired: false,
    parameters: [],
    tags: ['public', 'analytics']
  },
  {
    method: 'GET',
    path: '/api/users/email/:email',
    description: 'Lấy user theo email',
    category: 'User Management',
    service: 'user-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'email',
        type: 'string',
        required: true,
        in: 'path',
        description: 'Email address',
        example: 'user@example.com'
      }
    ],
    tags: ['public', 'lookup']
  },
  {
    method: 'GET',
    path: '/api/users/:id',
    description: 'Lấy user theo ID',
    category: 'User Management',
    service: 'user-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'id',
        type: 'string',
        required: true,
        in: 'path',
        description: 'User ID (UUID)',
        example: '123e4567-e89b-12d3-a456-426614174000'
      }
    ],
    tags: ['public', 'lookup']
  },
  {
    method: 'PUT',
    path: '/api/users/:id',
    description: 'Cập nhật user',
    category: 'User Management',
    service: 'user-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'id',
        type: 'string',
        required: true,
        in: 'path',
        description: 'User ID (UUID)',
        example: '123e4567-e89b-12d3-a456-426614174000'
      },
      {
        name: 'full_name',
        type: 'string',
        required: false,
        in: 'body',
        description: 'Full name',
        example: 'John Doe Updated'
      },
      {
        name: 'phone',
        type: 'string',
        required: false,
        in: 'body',
        description: 'Phone number',
        example: '+1234567890'
      },
      {
        name: 'address',
        type: 'string',
        required: false,
        in: 'body',
        description: 'Address',
        example: '456 New St, City, Country'
      }
    ],
    tags: ['public', 'update']
  },
  {
    method: 'DELETE',
    path: '/api/users/:id',
    description: 'Xóa user',
    category: 'User Management',
    service: 'user-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'id',
        type: 'string',
        required: true,
        in: 'path',
        description: 'User ID (UUID)',
        example: '123e4567-e89b-12d3-a456-426614174000'
      }
    ],
    tags: ['public', 'delete']
  },

  // Email Service Endpoints
  {
    method: 'POST',
    path: '/api/emails/send',
    description: 'Gửi email',
    category: 'Email Service',
    service: 'email-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'to',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Recipient email address',
        example: 'user@example.com'
      },
      {
        name: 'subject',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Email subject',
        example: 'Welcome to CryptoAnalyze'
      },
      {
        name: 'template',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Email template name',
        example: 'welcome'
      },
      {
        name: 'data',
        type: 'object',
        required: true,
        in: 'body',
        description: 'Template data',
        example: { name: 'John Doe', link: 'https://example.com' }
      }
    ],
    tags: ['public', 'send']
  },
  {
    method: 'POST',
    path: '/api/emails/queue',
    description: 'Thêm email vào queue',
    category: 'Email Service',
    service: 'email-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'to',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Recipient email address',
        example: 'user@example.com'
      },
      {
        name: 'subject',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Email subject',
        example: 'Welcome to CryptoAnalyze'
      },
      {
        name: 'template',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Email template name',
        example: 'welcome'
      },
      {
        name: 'data',
        type: 'object',
        required: true,
        in: 'body',
        description: 'Template data',
        example: { name: 'John Doe', link: 'https://example.com' }
      },
      {
        name: 'priority',
        type: 'number',
        required: false,
        in: 'body',
        description: 'Email priority (1-10)',
        example: 5
      }
    ],
    tags: ['public', 'queue']
  },
  {
    method: 'GET',
    path: '/api/emails/queue/status',
    description: 'Kiểm tra trạng thái queue',
    category: 'Email Service',
    service: 'email-service',
    authenticationRequired: false,
    parameters: [],
    tags: ['public', 'queue']
  },
  {
    method: 'GET',
    path: '/api/emails/logs',
    description: 'Lấy logs emails',
    category: 'Email Service',
    service: 'email-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'page',
        type: 'number',
        required: false,
        in: 'query',
        description: 'Page number',
        example: 1
      },
      {
        name: 'limit',
        type: 'number',
        required: false,
        in: 'query',
        description: 'Items per page',
        example: 10
      },
      {
        name: 'status',
        type: 'string',
        required: false,
        in: 'query',
        description: 'Email status filter',
        example: 'sent'
      }
    ],
    tags: ['public', 'logs']
  }
];

// Get all endpoints
router.get('/endpoints', (req, res) => {
  res.json({
    success: true,
    message: 'API Endpoints Documentation',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: apiEndpoints,
    services: {
      'auth-service': apiEndpoints.filter(ep => ep.service === 'auth-service'),
      'user-service': apiEndpoints.filter(ep => ep.service === 'user-service'),
      'email-service': apiEndpoints.filter(ep => ep.service === 'email-service')
    }
  });
});

// Get endpoints by service
router.get('/endpoints/:service', (req, res) => {
  const { service } = req.params;
  const serviceEndpoints = apiEndpoints.filter(ep => ep.service === service);
  
  if (serviceEndpoints.length === 0) {
    return res.status(404).json({
      success: false,
      message: `Service '${service}' not found`,
      availableServices: ['auth-service', 'user-service', 'email-service']
    });
  }

  return res.json({
    success: true,
    message: `API Endpoints for ${service}`,
    service,
    endpoints: serviceEndpoints
  });
});

export default router;
