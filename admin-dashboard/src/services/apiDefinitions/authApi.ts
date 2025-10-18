import { ApiEndpoint } from '../../types/api.types';

export const authApiEndpoints: ApiEndpoint[] = [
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
  }
];
