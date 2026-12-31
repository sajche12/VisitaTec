import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '../db/schema.js';

/**
 * Authorization middleware (HU-03, RF-03): allows the request only when the
 * authenticated user's role (loaded from the database by `authenticate`) is
 * in the allowed list. Must run after the authentication middleware.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return function authorize(req: Request, res: Response, next: NextFunction): void {
    if (req.user === undefined) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    next();
  };
}
