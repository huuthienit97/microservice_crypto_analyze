import dotenv from 'dotenv';

dotenv.config();

export const config = {
  server: {
    port: parseInt(process.env.PORT || '3006', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
  },
  database: {
    url: process.env.DATABASE_URL || '',
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  services: {
    apiGatewayUrl: process.env.API_GATEWAY_URL || 'http://localhost:3000',
    internalApiSecret: process.env.INTERNAL_API_SECRET || 'internal-service-secret-key',
  },
  cache: {
    permissionsTTL: 600, // 10 minutes
  },
  rateLimit: {
    windowMs: 900000, // 15 minutes
    maxRequests: 100,
  },
};
