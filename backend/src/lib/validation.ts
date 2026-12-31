import type { Response } from 'express';
import type { ZodError } from 'zod';

/** Shared 400 body for Zod validation failures (same shape across the API). */
export function sendValidationError(res: Response, error: ZodError): void {
  res.status(400).json({
    error: 'ValidationError',
    details: error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })),
  });
}
