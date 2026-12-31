import jwt from 'jsonwebtoken';
import type { UserRole } from '../db/schema.js';

/** Short-lived access token (ADR 0002, HU-02): one hour. */
export const ACCESS_TOKEN_TTL = '1h';

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
}

export function signAccessToken(payload: AccessTokenPayload, secret: string): string {
  return jwt.sign(payload, secret, { algorithm: 'HS256', expiresIn: ACCESS_TOKEN_TTL });
}
