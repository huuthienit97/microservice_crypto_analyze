import app from './app';
import { config } from './config';
import { logger } from './utils/logger';
import { testDatabaseConnection } from './utils/database';
import { testRedisConnection } from './utils/redis';

const startServer = async () => {
  try {
    // Test database connection
    logger.info('Testing database connection...');
    const dbHealth = await testDatabaseConnection();
    if (!dbHealth.connected) {
      throw new Error('Database connection failed');
    }
    logger.info('Database connection successful');

    // Test Redis connection
    logger.info('Testing Redis connection...');
    const redisHealth = await testRedisConnection();
    if (!redisHealth.connected) {
      logger.warn('Redis connection failed - continuing without Redis');
    } else {
      logger.info('Redis connection successful');
    }

    // Start server
    const server = app.listen(config.server.port, () => {
      logger.info(`Auth Service started successfully`, {
        port: config.server.port,
        environment: config.server.nodeEnv,
        database: dbHealth.connected ? 'connected' : 'disconnected',
        redis: redisHealth.connected ? 'connected' : 'disconnected'
      });
    });

    // Graceful shutdown
    const gracefulShutdown = (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully`);
      
      server.close(() => {
        logger.info('HTTP server closed');
        process.exit(0);
      });

      // Force close after 30 seconds
      setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 30000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error: any) {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
};

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { error: error.message, stack: error.stack });
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', { reason, promise });
  process.exit(1);
});

startServer();
