import { ApiEndpoint } from '../../types/api.types';

export const userApiEndpoints: ApiEndpoint[] = [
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
  {
    method: 'POST',
    path: '/api/users/internal/create',
    description: 'Tạo user nội bộ (internal)',
    category: 'User Management',
    service: 'user-service',
    authenticationRequired: true,
    parameters: [
      {
        name: 'user_id',
        type: 'string',
        required: true,
        in: 'body',
        description: 'User ID from auth service',
        example: '123e4567-e89b-12d3-a456-426614174000'
      },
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
      }
    ],
    tags: ['internal', 'create']
  }
];
