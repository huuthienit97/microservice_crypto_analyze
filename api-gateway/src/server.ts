import app from './app';
import { config } from './config';
import { logger } from './utils/logger';
import { serviceRegistry } from './utils/serviceRegistry';

const startServer = async () => {
  try {
    // Initialize service registry
    logger.info('Initializing service registry...');
    serviceRegistry.initializeDefaultServices();
    
    // Start periodic health checks
    serviceRegistry.startHealthChecks(30000); // Check every 30 seconds
    
    // Start server
    const server = app.listen(config.server.port, () => {
      logger.info('API Gateway started successfully', {
        port: config.server.port,
        environment: config.server.nodeEnv,
        services: {
          auth: config.services.authServiceUrl,
          user: config.services.userServiceUrl,
          email: config.services.emailServiceUrl
        }
      });
    });

    // Graceful shutdown
    const gracefulShutdown = (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully`);
      
      server.close(() => {
        logger.info('HTTP server closed');
        process.exit(0);
      });

      // Force close server after 10 seconds
      setTimeout(() => {
        logger.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', { error: error.message, stack: error.stack });
      gracefulShutdown('UNCAUGHT_EXCEPTION');
    });

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', { promise, reason });
      gracefulShutdown('UNHANDLED_REJECTION');
    });

  } catch (error: any) {
    logger.error('Failed to start API Gateway', { error: error.message, stack: error.stack });
    process.exit(1);
  }
};

// Start the server
startServer();
