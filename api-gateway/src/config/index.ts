import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export const config = {
  // Server configuration
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
  },

  // Service URLs
  services: {
    authServiceUrl: process.env.AUTH_SERVICE_URL || 'http://localhost:3003',
    userServiceUrl: process.env.USER_SERVICE_URL || 'http://localhost:3002',
    emailServiceUrl: process.env.EMAIL_SERVICE_URL || 'http://localhost:3004',
    rbacServiceUrl: process.env.RBAC_SERVICE_URL || 'http://localhost:3006',
    adminDashboardUrl: process.env.ADMIN_DASHBOARD_URL || 'http://localhost:3005',
  },

  // Authentication
  auth: {
    jwtSecret: process.env.JWT_ACCESS_SECRET || 'your-super-secret-access-jwt-key-here',
    internalApiSecret: process.env.INTERNAL_API_SECRET || 'internal-service-secret-key',
  },

  // Rate limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },

  // CORS configuration
  cors: {
    origin: [
      process.env.CORS_ORIGIN || 'http://localhost:3000',
      process.env.ADMIN_DASHBOARD_URL || 'http://localhost:3005'
    ],
    credentials: process.env.CORS_CREDENTIALS === 'true',
  },

  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || './logs/api-gateway.log',
  },

  // Circuit breaker configuration
  circuitBreaker: {
    timeout: parseInt(process.env.CIRCUIT_BREAKER_TIMEOUT || '5000', 10),
    threshold: parseInt(process.env.CIRCUIT_BREAKER_THRESHOLD || '5', 10),
    resetTimeout: parseInt(process.env.CIRCUIT_BREAKER_RESET_TIMEOUT || '30000', 10),
  },

  // Proxy configuration
  proxy: {
    timeout: parseInt(process.env.PROXY_TIMEOUT || '30000', 10),
    retryAttempts: parseInt(process.env.PROXY_RETRY_ATTEMPTS || '3', 10),
  },
};

// Validate required environment variables
const requiredEnvVars = ['JWT_ACCESS_SECRET', 'INTERNAL_API_SECRET'];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}
