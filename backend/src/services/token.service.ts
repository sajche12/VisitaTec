import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { userRoleEnum, type UserRole } from '../db/schema.js';

/** Short-lived access token (ADR 0002, HU-02): one hour. */
export const ACCESS_TOKEN_TTL = '1h';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
}

export function signAccessToken(payload: AccessTokenPayload, secret: string): string {
  return jwt.sign(payload, secret, { algorithm: 'HS256', expiresIn: ACCESS_TOKEN_TTL });
}

const accessTokenPayloadSchema = z.object({
  sub: z.string().uuid(),
  role: z.enum(userRoleEnum.enumValues),
});

/**
 * Verifies signature, algorithm and expiry, and checks the payload shape.
 * Throws on any invalid or expired token.
 */
export function verifyAccessToken(token: string, secret: string): AccessTokenPayload {
  const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
  const parsed = accessTokenPayloadSchema.safeParse(decoded);

  if (!parsed.success) {
    throw new Error('Invalid access token payload');
  }

  return parsed.data;
}
