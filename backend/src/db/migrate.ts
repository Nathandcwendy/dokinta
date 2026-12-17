/**
 * CLI script to apply pending SQL migrations from `backend/drizzle/` against MySQL.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import { closeDatabasePool, db } from './client.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsFolder = path.resolve(__dirname, '../../drizzle');

async function runMigrations(): Promise<void> {
  console.info(`Running MySQL migrations from ${migrationsFolder}...`);
  await migrate(db, { migrationsFolder });
  console.info('MySQL migrations completed successfully.');
}

runMigrations()
  .catch((error: unknown) => {
    console.error('Migration failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabasePool();
  });
