import cors from 'cors';
import express from 'express';
import { healthRouter } from './routes/health.routes.js';

export interface AppOptions {
  corsOrigin: string;
}

export function createApp(options: AppOptions): express.Express {
  const app = express();

  app.use(cors({ origin: options.corsOrigin }));
  app.use(express.json());

  app.use('/health', healthRouter);

  return app;
}
