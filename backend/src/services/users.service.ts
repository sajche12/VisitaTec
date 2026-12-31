import * as argon2 from 'argon2';
import { eq } from 'drizzle-orm';
import type { Database } from '../db/client.js';
import { users } from '../db/schema.js';
import { AppError } from '../lib/app-error.js';
import { publicUserColumns, type PublicUser } from './auth.service.js';

export interface CreateCoordinatorInput {
  fullName: string;
  email: string;
  password: string;
}

interface PgErrorCause {
  code?: string;
  constraint?: string;
}

/**
 * Creates a coordinator account (HU-04, RF-04) on behalf of an admin.
 * No university ID: it is only required for students.
 */
export async function createCoordinator(
  db: Database,
  input: CreateCoordinatorInput,
): Promise<PublicUser> {
  const email = input.email.trim().toLowerCase();

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing !== undefined) {
    throw new AppError(409, 'Email is already registered');
  }

  const passwordHash = await argon2.hash(input.password);

  try {
    const rows = await db
      .insert(users)
      .values({
        fullName: input.fullName.trim(),
        email,
        passwordHash,
        role: 'coordinator',
      })
      .returning(publicUserColumns);

    const created = rows[0];
    if (created === undefined) {
      throw new Error('Coordinator creation did not return the created user');
    }
    return created;
  } catch (error) {
    const cause = (error as { cause?: PgErrorCause }).cause;
    if (cause?.code === '23505') {
      throw new AppError(409, 'Email is already registered');
    }
    throw error;
  }
}

/** Activates or deactivates any account (HU-04, RF-04). 404 when the id is unknown. */
export async function setUserActive(
  db: Database,
  userId: string,
  isActive: boolean,
): Promise<PublicUser> {
  const rows = await db
    .update(users)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning(publicUserColumns);

  const updated = rows[0];
  if (updated === undefined) {
    throw new AppError(404, 'User not found');
  }
  return updated;
}
