import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { parseDatabaseUrlEnv } from '../config/env.js';
import { createDb } from './client.js';

const db = createDb(parseDatabaseUrlEnv().DATABASE_URL);

try {
  await migrate(db, { migrationsFolder: './drizzle' });
  console.log('Migrations applied');
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Migration failed -> ${message}`);
  process.exitCode = 1;
} finally {
  await db.$pool.end();
}
