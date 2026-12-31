import cors from 'cors';
import express from 'express';
import type { Database } from './db/client.js';
import { errorHandler } from './middleware/error-handler.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { healthRouter } from './routes/health.routes.js';

export interface AppOptions {
  corsOrigin: string;
  db: Database;
  jwtSecret: string;
}

export function createApp(options: AppOptions): express.Express {
  const app = express();

  app.use(cors({ origin: options.corsOrigin }));
  app.use(express.json());

  app.use('/health', healthRouter);
  app.use('/auth', createAuthRouter({ db: options.db, jwtSecret: options.jwtSecret }));

  app.use(errorHandler);

  return app;
}
