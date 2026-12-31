import type { AuthenticatedUser } from '../lib/auth-user.js';

declare global {
  namespace Express {
    interface Request {
      /** Set by the authentication middleware after verifying the JWT. */
      user?: AuthenticatedUser;
    }
  }
}

export {};
