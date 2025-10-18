import app from './app';
import { config } from './config';
import { database } from './utils/database';
import { redis } from './utils/redis';
import { logger } from './utils/logger';

const PORT = config.server.port;

async function startServer() {
  try {
    // Test database connection
    logger.info('Testing database connection...', { service: 'rbac-service' });
    await database.connect();
    logger.info('Database connection successful', { service: 'rbac-service' });

    // Test Redis connection
    logger.info('Testing Redis connection...', { service: 'rbac-service' });
    await redis.connect();
    logger.info('Redis connection successful', { service: 'rbac-service' });

    // Start Express server
    const server = app.listen(PORT, () => {
      logger.info('RBAC Service started successfully', {
        service: 'rbac-service',
        port: PORT,
        environment: config.server.nodeEnv,
        database: 'connected',
        redis: 'connected'
      });
    });

    // Graceful shutdown handlers
    const gracefulShutdown = async (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully`, { service: 'rbac-service' });
      
      server.close(async () => {
        logger.info('HTTP server closed', { service: 'rbac-service' });
        
        try {
          await database.close();
          await redis.close();
          logger.info('All connections closed', { service: 'rbac-service' });
          process.exit(0);
        } catch (error: any) {
          logger.error('Error during graceful shutdown', {
            service: 'rbac-service',
            error: error.message
          });
          process.exit(1);
        }
      });
    };

    // Handle shutdown signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception', {
        service: 'rbac-service',
        error: error.message,
        stack: error.stack
      });
      process.exit(1);
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection', {
        service: 'rbac-service',
        reason: reason,
        promise: promise
      });
      process.exit(1);
    });

  } catch (error: any) {
    logger.error('Failed to start RBAC Service', {
      service: 'rbac-service',
      error: error.message,
      stack: error.stack
    });
    process.exit(1);
  }
}

// Start the server
startServer();
