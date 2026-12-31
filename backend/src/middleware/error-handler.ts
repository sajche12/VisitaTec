import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/app-error.js';

/**
 * Express error middleware: maps `AppError` to its HTTP status and turns
 * anything else into a generic 500 without leaking internals to the client.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}
