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
  'reg.login@visitatec.test',
];
const TEST_CARNETS = ['REG0001', 'REG0002', 'REG0003'];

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

async function registerLoginUser() {
  await request(app).post('/auth/register').send({
    fullName: 'Reg Login',
    email: 'reg.login@visitatec.test',
    universityId: 'REG0003',
    password: 'Password123!',
  });
}

describe.skipIf(databaseUrl === undefined)('POST /auth/login (integration)', () => {
  beforeEach(async () => {
    await cleanup();
  });

  it('logs in with valid credentials and returns a JWT', async () => {
    await registerLoginUser();

    const response = await request(app).post('/auth/login').send({
      email: 'Reg.Login@Visitatec.test',
      password: 'Password123!',
    });

    expect(response.status).toBe(200);
    const body = response.body as RegisterSuccessBody;
    expect(body.user).toMatchObject({
      email: 'reg.login@visitatec.test',
      role: 'student',
      isActive: true,
    });
    expect(body.user).not.toHaveProperty('passwordHash');

    const decoded = jwt.verify(body.token, JWT_SECRET) as jwt.JwtPayload;
    expect(decoded.sub).toBe(body.user.id);
    expect(decoded.role).toBe('student');
  });

  it('rejects a wrong password with a generic 401', async () => {
    await registerLoginUser();

    const response = await request(app).post('/auth/login').send({
      email: 'reg.login@visitatec.test',
      password: 'WrongPassword!',
    });

    expect(response.status).toBe(401);
    expect((response.body as RegisterErrorBody).error).toBe('Invalid email or password');
  });

  it('uses the same generic message for an unknown email', async () => {
    const response = await request(app).post('/auth/login').send({
      email: 'nobody@visitatec.test',
      password: 'Password123!',
    });

    expect(response.status).toBe(401);
    expect((response.body as RegisterErrorBody).error).toBe('Invalid email or password');
  });

  it('rejects a deactivated account with the same generic 401', async () => {
    await registerLoginUser();
    await db
      .update(users)
      .set({ isActive: false })
      .where(eq(users.email, 'reg.login@visitatec.test'));

    const response = await request(app).post('/auth/login').send({
      email: 'reg.login@visitatec.test',
      password: 'Password123!',
    });

    expect(response.status).toBe(401);
    expect((response.body as RegisterErrorBody).error).toBe('Invalid email or password');
  });

  it('rejects an invalid login payload with 400', async () => {
    const response = await request(app).post('/auth/login').send({});

    expect(response.status).toBe(400);
    const body = response.body as RegisterErrorBody;
    expect(body.error).toBe('ValidationError');
    const fields = (body.details ?? []).map((detail) => detail.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
  });
});

describe('POST /auth/logout', () => {
  it('acknowledges sign-out with 204 (stateless token)', async () => {
    const response = await request(app).post('/auth/logout');

    expect(response.status).toBe(204);
  });
});

describe('auth rate limit (RNF-07)', () => {
  it('responds 429 after too many auth requests from the same IP', async () => {
    const limitedApp = createApp({
      corsOrigin: 'http://localhost:5173',
      db,
      jwtSecret: JWT_SECRET,
      authRateLimit: { windowMs: 60_000, max: 3 },
    });

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const allowed = await request(limitedApp).post('/auth/login').send({});
      expect(allowed.status).toBe(400);
    }

    const blocked = await request(limitedApp).post('/auth/login').send({});
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeDefined();
    expect((blocked.body as RegisterErrorBody).error).toMatch(/too many requests/i);
  });
});
