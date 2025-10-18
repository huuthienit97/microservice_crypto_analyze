import { Pool } from 'pg';
import { config } from '../config';
import { logger } from './logger';

// Create database connection pool
export const db = new Pool({
  connectionString: config.database.url,
  ssl: {
    rejectUnauthorized: false,
  },
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test database connection
export const testDatabaseConnection = async (): Promise<{ connected: boolean; responseTime: number }> => {
  const start = Date.now();
  
  try {
    const client = await db.connect();
    await client.query('SELECT 1');
    client.release();
    
    const responseTime = Date.now() - start;
    logger.info('Database connection successful', { responseTime });
    
    return { connected: true, responseTime };
  } catch (error: any) {
    const responseTime = Date.now() - start;
    logger.error('Database connection failed', { 
      error: error.message, 
      responseTime 
    });
    
    return { connected: false, responseTime };
  }
};

// Handle database errors
db.on('error', (err) => {
  logger.error('Database pool error', { error: err.message });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Closing database connections...');
  await db.end();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Closing database connections...');
  await db.end();
  process.exit(0);
});
