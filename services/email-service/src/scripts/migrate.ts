import { db } from '../utils/database';
import { logger } from '../utils/logger';
import fs from 'fs';
import path from 'path';
import { seedTemplates } from './seedTemplates';

const runMigration = async (): Promise<void> => {
  try {
    logger.info('Starting database migration...');

    // Read migration file
    const migrationPath = path.join(__dirname, '../../migrations/001_init_email_schema.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Split by semicolon and execute each statement
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);

    for (const statement of statements) {
      if (statement.trim()) {
        await db.query(statement);
        logger.debug('Migration statement executed', { statement: statement.substring(0, 100) + '...' });
      }
    }

    logger.info('Database migration completed successfully');

    // Seed default templates
    await seedTemplates();

    logger.info('Database setup completed successfully');

  } catch (error: any) {
    logger.error('Migration failed', { error: error.message });
    throw error;
  }
};

const main = async (): Promise<void> => {
  try {
    await runMigration();
    logger.info('Migration process completed successfully');
    process.exit(0);
  } catch (error: any) {
    logger.error('Migration process failed', { error: error.message });
    process.exit(1);
  }
};

// Run if called directly
if (require.main === module) {
  main();
}

export { runMigration };
