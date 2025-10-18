import app from './app';
import { config } from './config';
import { logger } from './utils/logger';
import { db } from './utils/database';
import { mailer } from './utils/mailer';
import { queueService } from './services/queue.service';

const startServer = async () => {
  try {
    // Test database connection
    logger.info('Testing database connection...');
    const dbHealth = await db.testDatabaseConnection();
    if (!dbHealth.connected) {
      throw new Error('Database connection failed');
    }
    logger.info('Database connection successful');

    // Test SMTP connection
    logger.info('Testing SMTP connection...');
    const smtpHealth = await mailer.testConnection();
    if (!smtpHealth.connected) {
      logger.warn('SMTP connection failed - continuing without SMTP');
    } else {
      logger.info('SMTP connection successful');
    }

    // Start server
    const server = app.listen(config.server.port, () => {
      logger.info(`Email Service started successfully`, {
        port: config.server.port,
        environment: config.server.nodeEnv,
        database: dbHealth.connected ? 'connected' : 'disconnected',
        smtp: smtpHealth.connected ? 'connected' : 'disconnected'
      });
    });

    // Graceful shutdown
    const gracefulShutdown = (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully`);
      
      server.close(async () => {
        logger.info('HTTP server closed');
        
        try {
          // Stop queue processor
          queueService.stopQueueProcessor();
          
          // Close database connections
          await db.close();
          logger.info('Database connections closed');
          
          // Close SMTP connections
          await mailer.close();
          logger.info('SMTP connections closed');
          
          process.exit(0);
        } catch (error: any) {
          logger.error('Error during graceful shutdown', { error: error.message });
          process.exit(1);
        }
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
