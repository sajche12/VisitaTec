import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535),
  CORS_ORIGIN: z.string().url(),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Parses and validates the process environment.
 * Throws a readable error listing the missing or invalid variables so the
 * process fails fast at startup instead of running half-configured.
 */
export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration -> ${details}`);
  }

  return result.data;
}
