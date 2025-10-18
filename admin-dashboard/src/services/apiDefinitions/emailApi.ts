import { ApiEndpoint } from '../../types/api.types';

export const emailApiEndpoints: ApiEndpoint[] = [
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
    method: 'POST',
    path: '/api/emails/verify',
    description: 'Xác thực email token',
    category: 'Email Service',
    service: 'email-service',
    authenticationRequired: false,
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
    path: '/api/emails/resend-verification',
    description: 'Gửi lại email xác thực',
    category: 'Email Service',
    service: 'email-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'email',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Email address to resend verification',
        example: 'user@example.com'
      }
    ],
    tags: ['public', 'verification']
  },
  {
    method: 'POST',
    path: '/api/emails/verification',
    description: 'Gửi email xác thực',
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
        name: 'token',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Verification token',
        example: 'abc123def456'
      }
    ],
    tags: ['public', 'verification']
  },
  {
    method: 'POST',
    path: '/api/emails/welcome',
    description: 'Gửi email chào mừng',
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
        name: 'name',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Recipient name',
        example: 'John Doe'
      }
    ],
    tags: ['public', 'welcome']
  },
  {
    method: 'POST',
    path: '/api/emails/password-reset',
    description: 'Gửi email reset password',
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
        name: 'token',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Password reset token',
        example: 'abc123def456'
      },
      {
        name: 'name',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Recipient name',
        example: 'John Doe'
      }
    ],
    tags: ['public', 'password-reset']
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
    method: 'POST',
    path: '/api/emails/queue/process',
    description: 'Xử lý queue emails',
    category: 'Email Service',
    service: 'email-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'limit',
        type: 'number',
        required: false,
        in: 'body',
        description: 'Number of emails to process',
        example: 10
      }
    ],
    tags: ['public', 'queue']
  },
  {
    method: 'POST',
    path: '/api/emails/queue/retry',
    description: 'Thử lại emails thất bại',
    category: 'Email Service',
    service: 'email-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'limit',
        type: 'number',
        required: false,
        in: 'body',
        description: 'Number of failed emails to retry',
        example: 5
      }
    ],
    tags: ['public', 'queue']
  },
  {
    method: 'POST',
    path: '/api/emails/queue/cleanup',
    description: 'Dọn dẹp emails cũ',
    category: 'Email Service',
    service: 'email-service',
    authenticationRequired: false,
    parameters: [
      {
        name: 'days',
        type: 'number',
        required: false,
        in: 'body',
        description: 'Number of days to keep emails',
        example: 30
      }
    ],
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
  },
  {
    method: 'POST',
    path: '/api/emails/webhooks/user-registered',
    description: 'Webhook khi user đăng ký',
    category: 'Email Service',
    service: 'email-service',
    authenticationRequired: true,
    parameters: [
      {
        name: 'user_id',
        type: 'string',
        required: true,
        in: 'body',
        description: 'User ID',
        example: '123e4567-e89b-12d3-a456-426614174000'
      },
      {
        name: 'email',
        type: 'string',
        required: true,
        in: 'body',
        description: 'User email',
        example: 'user@example.com'
      },
      {
        name: 'name',
        type: 'string',
        required: true,
        in: 'body',
        description: 'User name',
        example: 'John Doe'
      }
    ],
    tags: ['webhook', 'internal']
  },
  {
    method: 'POST',
    path: '/api/emails/webhooks/password-reset',
    description: 'Webhook khi reset password',
    category: 'Email Service',
    service: 'email-service',
    authenticationRequired: true,
    parameters: [
      {
        name: 'user_id',
        type: 'string',
        required: true,
        in: 'body',
        description: 'User ID',
        example: '123e4567-e89b-12d3-a456-426614174000'
      },
      {
        name: 'email',
        type: 'string',
        required: true,
        in: 'body',
        description: 'User email',
        example: 'user@example.com'
      },
      {
        name: 'token',
        type: 'string',
        required: true,
        in: 'body',
        description: 'Password reset token',
        example: 'abc123def456'
      }
    ],
    tags: ['webhook', 'internal']
  }
];
