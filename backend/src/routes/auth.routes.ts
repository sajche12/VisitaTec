import { Router } from 'express';
import type { Database } from '../db/client.js';
import { registerStudentSchema } from '../schemas/auth.schema.js';
import { registerStudent } from '../services/auth.service.js';

export interface AuthRouterOptions {
  db: Database;
  jwtSecret: string;
}

export function createAuthRouter(options: AuthRouterOptions): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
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

  return router;
}
