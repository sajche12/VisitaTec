import { config } from 'dotenv';
import { z } from 'zod';

// The repository .env lives at the project root, one level above /backend.
// When running from /backend (npm run db:migrate, db:seed, dev, ...), load it
// explicitly; the default `dotenv/config` only looks in the current directory.
// Real environment variables (docker compose, CI) always take precedence.
config({ path: new URL('../../../.env', import.meta.url) });

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535),
  CORS_ORIGIN: z.string().url(),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
});

export type Env = z.infer<typeof envSchema>;

const databaseUrlSchema = z.object({
  DATABASE_URL: z.string().min(1),
});

export type DatabaseUrlEnv = z.infer<typeof databaseUrlSchema>;

/**
 * Parses and validates the process environment.
 * Throws a readable error listing the missing or invalid variables so the
 * process fails fast at startup instead of running half-configured.
 */
export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return parseWith(envSchema, source);
}

/**
 * Parses only `DATABASE_URL`, for tools that talk to the database without
 * starting the HTTP server (for example the migration runner).
 */
export function parseDatabaseUrlEnv(source: NodeJS.ProcessEnv = process.env): DatabaseUrlEnv {
  return parseWith(databaseUrlSchema, source);
}

function parseWith<T extends z.ZodType>(schema: T, source: NodeJS.ProcessEnv): z.output<T> {
  const result = schema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration -> ${details}`);
  }

  return result.data;
}
