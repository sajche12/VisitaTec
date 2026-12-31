import { eq } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import type { Database } from '../db/client.js';
import { users } from '../db/schema.js';
import { verifyAccessToken } from '../services/token.service.js';

const UNAUTHORIZED_MESSAGE = 'Invalid or expired token';

function readBearerToken(header: string | undefined): string | undefined {
  if (header === undefined) {
    return undefined;
  }
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match?.[1];
}

/**
 * Authentication middleware (HU-03, RF-03): verifies the `Authorization:
 * Bearer <token>` access token and loads the user from the database so a
 * deactivated account or a role changed since sign-in takes effect at once.
 * Responses never say whether the token or the account was the problem.
 */
export function createAuthenticateMiddleware(db: Database, jwtSecret: string) {
  return async function authenticate(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const token = readBearerToken(req.headers.authorization);

    if (token === undefined) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    let userId: string;
    try {
      userId = verifyAccessToken(token, jwtSecret).sub;
    } catch {
      res.status(401).json({ error: UNAUTHORIZED_MESSAGE });
      return;
    }

    const [user] = await db
      .select({ id: users.id, role: users.role, isActive: users.isActive })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (user === undefined || !user.isActive) {
      res.status(401).json({ error: UNAUTHORIZED_MESSAGE });
      return;
    }

    req.user = { id: user.id, role: user.role };
    next();
  };
}
