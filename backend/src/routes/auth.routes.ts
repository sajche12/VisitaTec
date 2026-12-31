import { Router, type RequestHandler } from 'express';
import type { Database } from '../db/client.js';
import { createRateLimiter, type RateLimitConfig } from '../middleware/rate-limit.js';
import { loginSchema, registerStudentSchema } from '../schemas/auth.schema.js';
import { getPublicUserById, loginUser, registerStudent } from '../services/auth.service.js';

export interface AuthRouterOptions {
  db: Database;
  jwtSecret: string;
  /** Authentication middleware (HU-03), applied to `/auth/me`. */
  authenticate: RequestHandler;
  /** Overrides the default auth rate limit (RNF-07); used by tests. */
  rateLimit?: RateLimitConfig;
}

/** Requests to the auth endpoints allowed per IP inside the window (RNF-07). */
const DEFAULT_RATE_LIMIT: RateLimitConfig = { windowMs: 15 * 60 * 1000, max: 20 };

export function createAuthRouter(options: AuthRouterOptions): Router {
  const router = Router();
  const limiter = createRateLimiter(options.rateLimit ?? DEFAULT_RATE_LIMIT);

  router.post('/register', limiter, async (req, res) => {
    const parsed = registerStudentSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: 'ValidationError',
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }

    const registration = await registerStudent(options.db, parsed.data, options.jwtSecret);
    res.status(201).json(registration);
  });

  router.post('/login', limiter, async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: 'ValidationError',
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }

    const result = await loginUser(options.db, parsed.data, options.jwtSecret);
    res.status(200).json(result);
  });

  // Access tokens are stateless (ADR 0002): signing out is done by the client
  // discarding its token. This endpoint only acknowledges the request.
  router.post('/logout', (_req, res) => {
    res.status(204).end();
  });

  // Protected endpoint used by the client to restore the session from its token.
  router.get('/me', options.authenticate, async (req, res) => {
    const userId = req.user?.id;

    if (userId === undefined) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const user = await getPublicUserById(options.db, userId);

    if (user === undefined) {
      res.status(401).json({ error: 'Invalid or expired token' });
      return;
    }

    res.status(200).json({ user });
  });

  return router;
}
