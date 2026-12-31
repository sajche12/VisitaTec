import { eq, inArray } from 'drizzle-orm';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createDb } from '../db/client.js';
import { users, type UserRole } from '../db/schema.js';
import { signAccessToken } from '../services/token.service.js';
import { createAuthenticateMiddleware } from './authenticate.js';
import { requireRole } from './authorize.js';

const JWT_SECRET = 'test-secret-with-at-least-32-characters!';
const databaseUrl = process.env.DATABASE_URL;
const TEST_EMAILS = [
  'mw.student@visitatec.test',
  'mw.coordinator@visitatec.test',
  'mw.admin@visitatec.test',
];

const db = createDb(databaseUrl ?? 'postgres://visitatec:visitatec@localhost:5432/visitatec');

const app = createApp({ corsOrigin: 'http://localhost:5173', db, jwtSecret: JWT_SECRET });

type TestUserRole = UserRole;

async function createUser(role: TestUserRole, email: string) {
  const [row] = await db
    .insert(users)
    .values({
      fullName: `MW ${role}`,
      email,
      ...(role === 'student' ? { universityId: `MW-${email.split('@')[0]}` } : {}),
      passwordHash: 'not-a-real-hash',
      role,
    })
    .returning({ id: users.id, role: users.role });
  return row;
}

function tokenFor(user: { id: string; role: TestUserRole }): string {
  return signAccessToken({ sub: user.id, role: user.role }, JWT_SECRET);
}

beforeEach(async () => {
  if (databaseUrl === undefined) return;
  await db.delete(users).where(inArray(users.email, TEST_EMAILS));
});

afterAll(async () => {
  if (databaseUrl !== undefined) {
    await db.delete(users).where(inArray(users.email, TEST_EMAILS));
  }
  await db.$pool.end();
});

describe.skipIf(databaseUrl === undefined)('authentication middleware (HU-03)', () => {
  it('rejects a request without a token with 401', async () => {
    const response = await request(app).get('/auth/me');
    expect(response.status).toBe(401);
  });

  it('rejects an invalid token with 401', async () => {
    const response = await request(app)
      .get('/auth/me')
      .set('Authorization', 'Bearer not-a-valid-token');
    expect(response.status).toBe(401);
  });

  it('rejects a token signed with another secret with 401', async () => {
    const student = await createUser('student', TEST_EMAILS[0] ?? '');
    const wrongToken = jwt.sign(
      { sub: student?.id, role: 'student' },
      'another-secret-with-at-least-32-characters!',
      { algorithm: 'HS256', expiresIn: '1h' },
    );

    const response = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${wrongToken}`);
    expect(response.status).toBe(401);
  });

  it('rejects an expired token with 401', async () => {
    const student = await createUser('student', TEST_EMAILS[0] ?? '');
    const expired = jwt.sign(
      { sub: student?.id, role: 'student', exp: Math.floor(Date.now() / 1000) - 60 },
      JWT_SECRET,
      { algorithm: 'HS256' },
    );

    const response = await request(app).get('/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(response.status).toBe(401);
  });

  it('accepts a valid token for an active user and returns the public profile', async () => {
    const student = await createUser('student', TEST_EMAILS[0] ?? '');
    const token = tokenFor(student!);

    const response = await request(app).get('/auth/me').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ user: { id: student?.id, role: 'student' } });
    expect(response.body.user.email).toBe(TEST_EMAILS[0]);
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a token whose user was deactivated', async () => {
    const student = await createUser('student', TEST_EMAILS[0] ?? '');
    const token = tokenFor(student!);
    await db.update(users).set({ isActive: false }).where(eq(users.id, student!.id));

    const response = await request(app).get('/auth/me').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(401);
  });

  it('rejects a token for a user that no longer exists', async () => {
    const fakeUserId = '00000000-0000-4000-8000-000000000000';
    const token = signAccessToken({ sub: fakeUserId, role: 'student' }, JWT_SECRET);

    const response = await request(app).get('/auth/me').set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(401);
  });
});

describe.skipIf(databaseUrl === undefined)('role authorization middleware (HU-03, RF-03)', () => {
  function buildProbeApp() {
    const probe = express();
    const authenticate = createAuthenticateMiddleware(db, JWT_SECRET);
    probe.use(express.json());

    probe.get('/probe/student-only', authenticate, requireRole('student'), (_req, res) => {
      res.status(200).json({ ok: true });
    });
    probe.get('/probe/coordinator-only', authenticate, requireRole('coordinator'), (_req, res) => {
      res.status(200).json({ ok: true });
    });
    probe.get('/probe/admin-only', authenticate, requireRole('admin'), (_req, res) => {
      res.status(200).json({ ok: true });
    });
    probe.get('/probe/staff', authenticate, requireRole('coordinator', 'admin'), (_req, res) => {
      res.status(200).json({ ok: true });
    });

    return probe;
  }

  const probe = buildProbeApp();

  it('returns 401 when the probe endpoint is called without authentication', async () => {
    const response = await request(probe).get('/probe/coordinator-only');
    expect(response.status).toBe(401);
  });

  const matrix: { role: TestUserRole; endpoint: string; expected: number }[] = [
    { role: 'student', endpoint: '/probe/student-only', expected: 200 },
    { role: 'student', endpoint: '/probe/coordinator-only', expected: 403 },
    { role: 'student', endpoint: '/probe/admin-only', expected: 403 },
    { role: 'student', endpoint: '/probe/staff', expected: 403 },
    { role: 'coordinator', endpoint: '/probe/student-only', expected: 403 },
    { role: 'coordinator', endpoint: '/probe/coordinator-only', expected: 200 },
    { role: 'coordinator', endpoint: '/probe/admin-only', expected: 403 },
    { role: 'coordinator', endpoint: '/probe/staff', expected: 200 },
    { role: 'admin', endpoint: '/probe/student-only', expected: 403 },
    { role: 'admin', endpoint: '/probe/coordinator-only', expected: 403 },
    { role: 'admin', endpoint: '/probe/admin-only', expected: 200 },
    { role: 'admin', endpoint: '/probe/staff', expected: 200 },
  ];

  for (const { role, endpoint, expected } of matrix) {
    it(`${role} calling ${endpoint} gets ${expected}`, async () => {
      const email =
        role === 'student'
          ? TEST_EMAILS[0]!
          : role === 'coordinator'
            ? TEST_EMAILS[1]!
            : TEST_EMAILS[2]!;
      const user = await createUser(role, email);

      const response = await request(probe)
        .get(endpoint)
        .set('Authorization', `Bearer ${tokenFor(user!)}`);

      expect(response.status).toBe(expected);
    });
  }

  it('uses the role stored in the database, not the one claimed by the token', async () => {
    const student = await createUser('student', TEST_EMAILS[0] ?? '');
    const forgedToken = jwt.sign({ sub: student!.id, role: 'admin' }, JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: '1h',
    });

    const response = await request(probe)
      .get('/probe/admin-only')
      .set('Authorization', `Bearer ${forgedToken}`);

    expect(response.status).toBe(403);
  });
});
