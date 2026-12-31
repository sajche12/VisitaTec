import type { UserRole } from '../db/schema.js';

/** Authenticated caller resolved from the JWT and the database. */
export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}
