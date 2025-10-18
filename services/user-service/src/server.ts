import app from './app';
import { config } from './config';
import { logger } from './utils/logger';
import { db } from './utils/database';

const PORT = config.server.port;

// Start server
const server = app.listen(PORT, () => {
  logger.info(`User Service started on port ${PORT}`, {
    port: PORT,
    nodeEnv: config.server.nodeEnv,
    timestamp: new Date().toISOString()
  });
});

// Handle server errors
server.on('error', (error: any) => {
  if (error.syscall !== 'listen') {
    throw error;
  }

  const bind = typeof PORT === 'string' ? 'Pipe ' + PORT : 'Port ' + PORT;

  switch (error.code) {
    case 'EACCES':
      logger.error(`${bind} requires elevated privileges`);
      process.exit(1);
      break;
    case 'EADDRINUSE':
      logger.error(`${bind} is already in use`);
      process.exit(1);
      break;
    default:
      throw error;
  }
});

// Graceful shutdown
const gracefulShutdown = async (signal: string) => {
  logger.info(`${signal} received, starting graceful shutdown`);
  
  server.close(async () => {
    logger.info('HTTP server closed');
    
    try {
      await db.close();
      logger.info('Database connection closed');
      process.exit(0);
    } catch (error: any) {
      logger.error('Error during graceful shutdown', { error: error.message });
      process.exit(1);
    }
  });
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

export default server;
