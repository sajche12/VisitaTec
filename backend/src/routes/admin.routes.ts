import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import type { Database } from '../db/client.js';
import { sendValidationError } from '../lib/validation.js';
import { requireRole } from '../middleware/authorize.js';
import { createCoordinatorSchema, setUserActiveSchema } from '../schemas/admin.schema.js';
import { createCoordinator, setUserActive } from '../services/users.service.js';

export interface AdminRouterOptions {
  db: Database;
  /** Authentication middleware (HU-03); every route here is admin-only. */
  authenticate: RequestHandler;
}

const userIdSchema = z.string().uuid();

export function createAdminRouter(options: AdminRouterOptions): Router {
  const router = Router();

  // HU-04: only admins manage coordinators and account activation (RF-04).
  router.use(options.authenticate, requireRole('admin'));

  router.post('/coordinators', async (req, res) => {
    const parsed = createCoordinatorSchema.safeParse(req.body);

    if (!parsed.success) {
      sendValidationError(res, parsed.error);
      return;
    }

    const coordinator = await createCoordinator(options.db, parsed.data);
    res.status(201).json({ user: coordinator });
  });

  router.patch('/users/:id/active', async (req, res) => {
    const id = userIdSchema.safeParse(req.params.id);

    if (!id.success) {
      sendValidationError(res, id.error);
      return;
    }

    const parsed = setUserActiveSchema.safeParse(req.body);

    if (!parsed.success) {
      sendValidationError(res, parsed.error);
      return;
    }

    const user = await setUserActive(options.db, id.data, parsed.data.isActive);
    res.status(200).json({ user });
  });

  return router;
}
