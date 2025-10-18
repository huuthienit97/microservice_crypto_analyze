const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const config = {
  connectionString: process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_HANdoIW9fr2u@ep-gentle-waterfall-a18tu6pb-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require'
};

const pool = new Pool({
  connectionString: config.connectionString,
  ssl: {
    rejectUnauthorized: false
  }
});

async function runMigrations() {
  const client = await pool.connect();
  
  try {
    console.log('Starting RBAC database migrations...');
    
    // Read and execute migration files
    const migrationsDir = path.join(__dirname, '../migrations');
    const migrationFiles = fs.readdirSync(migrationsDir).sort();
    
    for (const file of migrationFiles) {
      if (file.endsWith('.sql')) {
        console.log(`Running migration: ${file}`);
        const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
        await client.query(sql);
        console.log(`✅ Migration ${file} completed`);
      }
    }
    
    console.log('🎉 All migrations completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations().catch(console.error);
