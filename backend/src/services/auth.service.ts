import * as argon2 from 'argon2';
import { eq, or } from 'drizzle-orm';
import type { Database } from '../db/client.js';
import { users, type UserRole } from '../db/schema.js';
import { AppError } from '../lib/app-error.js';
import { signAccessToken } from './token.service.js';

export interface RegisterStudentInput {
  fullName: string;
  email: string;
  universityId: string;
  password: string;
}

/** User fields that are safe to return from the API (never `password_hash`). */
export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  universityId: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
}

export interface RegistrationResult {
  user: PublicUser;
  token: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

/** Loads the public user columns for an id, or undefined when it does not exist. */
export async function getPublicUserById(db: Database, id: string): Promise<PublicUser | undefined> {
  const [user] = await db.select(publicUserColumns).from(users).where(eq(users.id, id)).limit(1);
  return user;
}

/** Same message for unknown email, wrong password and inactive account (RF-02). */
export const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

const publicUserColumns = {
  id: users.id,
  fullName: users.fullName,
  email: users.email,
  universityId: users.universityId,
  role: users.role,
  isActive: users.isActive,
  createdAt: users.createdAt,
};

export { publicUserColumns };

interface PgErrorCause {
  code?: string;
  constraint?: string;
}

function duplicateError(constraint: string | undefined): AppError {
  if (constraint === 'users_university_id_unique') {
    return new AppError(409, 'University ID is already registered');
  }
  return new AppError(409, 'Email is already registered');
}

/**
 * Creates a student account (HU-01, RF-01): validates that email and
 * university ID are free, hashes the password with argon2 (RNF-04) and
 * returns the public user plus a signed access token (ADR 0002).
 */
export async function registerStudent(
  db: Database,
  input: RegisterStudentInput,
  jwtSecret: string,
): Promise<RegistrationResult> {
  const email = input.email.trim().toLowerCase();
  const universityId = input.universityId.trim();

  const [existing] = await db
    .select({ email: users.email, universityId: users.universityId })
    .from(users)
    .where(or(eq(users.email, email), eq(users.universityId, universityId)))
    .limit(1);

  if (existing !== undefined) {
    throw existing.email === email
      ? duplicateError('users_email_unique')
      : duplicateError('users_university_id_unique');
  }

  const passwordHash = await argon2.hash(input.password);

  let created: PublicUser | undefined;
  try {
    const rows = await db
      .insert(users)
      .values({
        fullName: input.fullName.trim(),
        email,
        universityId,
        passwordHash,
        role: 'student',
      })
      .returning(publicUserColumns);
    created = rows[0];
  } catch (error) {
    const cause = (error as { cause?: PgErrorCause }).cause;
    if (cause?.code === '23505') {
      // Lost a race against a concurrent registration with the same email or carnet.
      throw duplicateError(cause.constraint);
    }
    throw error;
  }

  if (created === undefined) {
    throw new Error('Student registration did not return the created user');
  }

  const token = signAccessToken({ sub: created.id, role: created.role }, jwtSecret);
  return { user: created, token };
}

/**
 * Authenticates a user with email and password (HU-02, RF-02). Unknown email,
 * wrong password and deactivated accounts get the same generic 401 so the
 * response never reveals which part failed.
 */
export async function loginUser(
  db: Database,
  input: LoginInput,
  jwtSecret: string,
): Promise<RegistrationResult> {
  const email = input.email.trim().toLowerCase();

  const [user] = await db
    .select({
      ...publicUserColumns,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (user === undefined) {
    throw new AppError(401, INVALID_CREDENTIALS_MESSAGE);
  }

  const passwordMatches = await argon2.verify(user.passwordHash, input.password);

  if (!passwordMatches || !user.isActive) {
    throw new AppError(401, INVALID_CREDENTIALS_MESSAGE);
  }

  const publicUser: PublicUser = {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    universityId: user.universityId,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };

  const token = signAccessToken({ sub: publicUser.id, role: publicUser.role }, jwtSecret);
  return { user: publicUser, token };
}
