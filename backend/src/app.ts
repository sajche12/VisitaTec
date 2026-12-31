import cors from 'cors';
import express from 'express';
import type { Database } from './db/client.js';
import { createAuthenticateMiddleware } from './middleware/authenticate.js';
import { errorHandler } from './middleware/error-handler.js';
import type { RateLimitConfig } from './middleware/rate-limit.js';
import { createAdminRouter } from './routes/admin.routes.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { healthRouter } from './routes/health.routes.js';

export interface AppOptions {
  corsOrigin: string;
  db: Database;
  jwtSecret: string;
  /** Overrides the auth rate limit (RNF-07); tests use a small limit. */
  authRateLimit?: RateLimitConfig;
}

export function createApp(options: AppOptions): express.Express {
  const app = express();
  const authenticate = createAuthenticateMiddleware(options.db, options.jwtSecret);

  app.use(cors({ origin: options.corsOrigin }));
  app.use(express.json());

  app.use('/health', healthRouter);
  app.use(
    '/auth',
    createAuthRouter({
      db: options.db,
      jwtSecret: options.jwtSecret,
      authenticate,
      ...(options.authRateLimit === undefined ? {} : { rateLimit: options.authRateLimit }),
    }),
  );
  app.use('/admin', createAdminRouter({ db: options.db, authenticate }));

  app.use(errorHandler);

  return app;
}
