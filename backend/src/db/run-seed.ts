import { parseDatabaseUrlEnv } from '../config/env.js';
import { createDb } from './client.js';
import { seed } from './seed.js';

const db = createDb(parseDatabaseUrlEnv().DATABASE_URL);

try {
  const summary = await seed(db);
  console.log(
    `Seed complete -> users: ${summary.usersCreated} created, ${summary.usersSkipped} skipped; companies: ${summary.companiesCreated} created, ${summary.companiesSkipped} skipped`,
  );
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Seed failed -> ${message}`);
  process.exitCode = 1;
} finally {
  await db.$pool.end();
}
