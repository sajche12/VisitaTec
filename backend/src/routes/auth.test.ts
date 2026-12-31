import * as argon2 from 'argon2';
import { eq, inArray } from 'drizzle-orm';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createDb } from '../db/client.js';
import { users } from '../db/schema.js';

const JWT_SECRET = 'test-secret-with-at-least-32-characters!';
const databaseUrl = process.env.DATABASE_URL;
const TEST_EMAILS = [
  'reg.test@visitatec.test',
  'reg.dupe-email@visitatec.test',
  'reg.dupe-carnet@visitatec.test',
];
const TEST_CARNETS = ['REG0001', 'REG0002'];

interface RegisterErrorBody {
  error: string;
  details?: { field: string; message: string }[];
}

interface RegisterSuccessBody {
  user: {
    id: string;
    fullName: string;
    email: string;
    universityId: string | null;
    role: string;
    isActive: boolean;
  };
  token: string;
}

const db = createDb(databaseUrl ?? 'postgres://visitatec:visitatec@localhost:5432/visitatec');
const app = createApp({
  corsOrigin: 'http://localhost:5173',
  db,
  jwtSecret: JWT_SECRET,
});

async function cleanup() {
  await db.delete(users).where(inArray(users.email, TEST_EMAILS));
  await db.delete(users).where(inArray(users.universityId, TEST_CARNETS));
}

afterAll(async () => {
  if (databaseUrl !== undefined) {
    await cleanup();
  }
  await db.$pool.end();
});

describe('POST /auth/register validation', () => {
  it('rejects a password shorter than 8 characters', async () => {
    const response = await request(app).post('/auth/register').send({
      fullName: 'Reg Test',
      email: 'reg.test@visitatec.test',
      universityId: 'REG0001',
      password: 'short77',
    });

    expect(response.status).toBe(400);
    const body = response.body as RegisterErrorBody;
    expect(body.error).toBe('ValidationError');
    expect(body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: 'password',
          message: expect.stringContaining('8 characters'),
        }),
      ]),
    );
  });

  it('rejects an invalid email', async () => {
    const response = await request(app).post('/auth/register').send({
      fullName: 'Reg Test',
      email: 'not-an-email',
      universityId: 'REG0001',
      password: 'Password123!',
    });

    expect(response.status).toBe(400);
    const body = response.body as RegisterErrorBody;
    expect(body.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'email' })]),
    );
  });

  it('rejects missing required fields', async () => {
    const response = await request(app).post('/auth/register').send({});

    expect(response.status).toBe(400);
    const body = response.body as RegisterErrorBody;
    const fields = (body.details ?? []).map((detail) => detail.field);
    expect(fields).toEqual(
      expect.arrayContaining(['fullName', 'email', 'universityId', 'password']),
    );
  });
});

describe.skipIf(databaseUrl === undefined)('POST /auth/register (integration)', () => {
  beforeEach(async () => {
    await cleanup();
  });

  it('creates a student, hashes the password and returns a JWT', async () => {
    const response = await request(app).post('/auth/register').send({
      fullName: 'Reg Test',
      email: 'Reg.Test@Visitatec.test',
      universityId: 'REG0001',
      password: 'Password123!',
    });

    expect(response.status).toBe(201);
    const body = response.body as RegisterSuccessBody;

    expect(body.user).toMatchObject({
      fullName: 'Reg Test',
      email: 'reg.test@visitatec.test',
      universityId: 'REG0001',
      role: 'student',
      isActive: true,
    });
    expect(body.user).not.toHaveProperty('passwordHash');
    expect(body.user).not.toHaveProperty('password_hash');

    const [stored] = await db
      .select()
      .from(users)
      .where(eq(users.email, 'reg.test@visitatec.test'));
    expect(stored).toBeDefined();
    expect(stored?.passwordHash).not.toBe('Password123!');
    expect(stored?.passwordHash.startsWith('$argon2')).toBe(true);
    expect(await argon2.verify(stored?.passwordHash ?? '', 'Password123!')).toBe(true);

    const decoded = jwt.verify(body.token, JWT_SECRET) as jwt.JwtPayload;
    expect(decoded.sub).toBe(stored?.id);
    expect(decoded.role).toBe('student');
  });

  it('rejects a duplicate email with 409 and creates no second account', async () => {
    await request(app).post('/auth/register').send({
      fullName: 'Reg Dupe Email',
      email: 'reg.dupe-email@visitatec.test',
      universityId: 'REG0001',
      password: 'Password123!',
    });

    const response = await request(app).post('/auth/register').send({
      fullName: 'Reg Dupe Email 2',
      email: 'reg.dupe-email@visitatec.test',
      universityId: 'REG0002',
      password: 'Password123!',
    });

    expect(response.status).toBe(409);
    expect((response.body as RegisterErrorBody).error).toMatch(/email/i);

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, 'reg.dupe-email@visitatec.test'));
    expect(rows).toHaveLength(1);
  });

  it('rejects a duplicate university ID with 409', async () => {
    await request(app).post('/auth/register').send({
      fullName: 'Reg Dupe Carnet',
      email: 'reg.dupe-carnet@visitatec.test',
      universityId: 'REG0001',
      password: 'Password123!',
    });

    const response = await request(app).post('/auth/register').send({
      fullName: 'Reg Dupe Carnet 2',
      email: 'reg.test@visitatec.test',
      universityId: 'REG0001',
      password: 'Password123!',
    });

    expect(response.status).toBe(409);
    expect((response.body as RegisterErrorBody).error).toMatch(/university id/i);
  });
});
