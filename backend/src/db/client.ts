import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { parseEnv } from '../config/env.js';
import * as schema from './schema.js';

export type Database = ReturnType<typeof createDb>;

/**
 * Creates the database client from the validated environment (`DATABASE_URL`).
 * Expects the caller to `end()` the underlying pool on shutdown.
 */
export function createDb(databaseUrl: string = parseEnv().DATABASE_URL) {
  const pool = new Pool({ connectionString: databaseUrl });
  const db = drizzle(pool, { schema });
  return Object.assign(db, { $pool: pool });
}
