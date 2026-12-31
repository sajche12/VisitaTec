import * as argon2 from 'argon2';
import { eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { createDb } from '../db/client.js';
import { users, type UserRole } from '../db/schema.js';
import { signAccessToken } from '../services/token.service.js';

const JWT_SECRET = 'test-secret-with-at-least-32-characters!';
const databaseUrl = process.env.DATABASE_URL;
const TEST_EMAILS = [
  'adm.admin@visitatec.test',
  'adm.coordinator@visitatec.test',
  'adm.student@visitatec.test',
  'adm.created@visitatec.test',
];
const TEST_CARNETS = ['ADM0001'];

interface ApiErrorBody {
  error: string;
  details?: { field: string; message: string }[];
}

interface ApiUser {
  id: string;
  fullName: string;
  email: string;
  universityId: string | null;
  role: string;
  isActive: boolean;
}

const db = createDb(databaseUrl ?? 'postgres://visitatec:visitatec@localhost:5432/visitatec');
const app = createApp({ corsOrigin: 'http://localhost:5173', db, jwtSecret: JWT_SECRET });
const passwordHash = await argon2.hash('Password123!');

async function cleanup() {
  await db.delete(users).where(inArray(users.email, TEST_EMAILS));
  await db.delete(users).where(inArray(users.universityId, TEST_CARNETS));
}

async function createUser(role: UserRole, email: string) {
  const [row] = await db
    .insert(users)
    .values({
      fullName: `Adm ${role}`,
      email,
      ...(role === 'student' ? { universityId: TEST_CARNETS[0] ?? 'ADM0001' } : {}),
      passwordHash,
      role,
    })
    .returning({ id: users.id, role: users.role });
  return row;
}

function bearer(id: string, role: UserRole): string {
  return `Bearer ${signAccessToken({ sub: id, role }, JWT_SECRET)}`;
}

afterAll(async () => {
  if (databaseUrl !== undefined) {
    await cleanup();
  }
  await db.$pool.end();
});

describe.skipIf(databaseUrl === undefined)('admin coordinators (HU-04, RF-04)', () => {
  beforeEach(async () => {
    await cleanup();
  });

  it('lets an admin create a coordinator with role coordinator', async () => {
    const admin = await createUser('admin', 'adm.admin@visitatec.test');

    const response = await request(app)
      .post('/admin/coordinators')
      .set('Authorization', bearer(admin!.id, 'admin'))
      .send({
        fullName: 'Nuevo Coordinador',
        email: 'Adm.Created@Visitatec.test',
        password: 'Password123!',
      });

    expect(response.status).toBe(201);
    const body = response.body as { user: ApiUser };
    expect(body.user).toMatchObject({
      fullName: 'Nuevo Coordinador',
      email: 'adm.created@visitatec.test',
      role: 'coordinator',
      isActive: true,
      universityId: null,
    });
    expect(body.user).not.toHaveProperty('passwordHash');

    const [stored] = await db
      .select()
      .from(users)
      .where(eq(users.email, 'adm.created@visitatec.test'));
    expect(stored).toBeDefined();
    expect(await argon2.verify(stored?.passwordHash ?? '', 'Password123!')).toBe(true);

    const login = await request(app).post('/auth/login').send({
      email: 'adm.created@visitatec.test',
      password: 'Password123!',
    });
    expect(login.status).toBe(200);
    expect((login.body as { user: ApiUser }).user.role).toBe('coordinator');
  });

  it('rejects a duplicate coordinator email with 409', async () => {
    const admin = await createUser('admin', 'adm.admin@visitatec.test');
    await createUser('coordinator', 'adm.coordinator@visitatec.test');

    const response = await request(app)
      .post('/admin/coordinators')
      .set('Authorization', bearer(admin!.id, 'admin'))
      .send({
        fullName: 'Duplicado',
        email: 'adm.coordinator@visitatec.test',
        password: 'Password123!',
      });

    expect(response.status).toBe(409);
    expect((response.body as ApiErrorBody).error).toMatch(/email/i);
  });

  it('rejects an invalid coordinator payload with 400', async () => {
    const admin = await createUser('admin', 'adm.admin@visitatec.test');

    const response = await request(app)
      .post('/admin/coordinators')
      .set('Authorization', bearer(admin!.id, 'admin'))
      .send({ fullName: 'Sin datos', email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(400);
    const body = response.body as ApiErrorBody;
    expect(body.error).toBe('ValidationError');
    const fields = (body.details ?? []).map((detail) => detail.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
  });

  it('returns 403 when a student or coordinator tries to create a coordinator', async () => {
    const student = await createUser('student', 'adm.student@visitatec.test');
    const coordinator = await createUser('coordinator', 'adm.coordinator@visitatec.test');

    for (const caller of [student!, coordinator!]) {
      const response = await request(app)
        .post('/admin/coordinators')
        .set('Authorization', bearer(caller.id, caller.role))
        .send({
          fullName: 'No Autorizado',
          email: 'adm.created@visitatec.test',
          password: 'Password123!',
        });

      expect(response.status).toBe(403);
    }

    const rows = await db.select().from(users).where(eq(users.email, 'adm.created@visitatec.test'));
    expect(rows).toHaveLength(0);
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).post('/admin/coordinators').send({
      fullName: 'Sin Token',
      email: 'adm.created@visitatec.test',
      password: 'Password123!',
    });

    expect(response.status).toBe(401);
  });

  it('returns 403 when a coordinator tries to deactivate an account', async () => {
    const coordinator = await createUser('coordinator', 'adm.coordinator@visitatec.test');
    const student = await createUser('student', 'adm.student@visitatec.test');

    const response = await request(app)
      .patch(`/admin/users/${student!.id}/active`)
      .set('Authorization', bearer(coordinator!.id, 'coordinator'))
      .send({ isActive: false });

    expect(response.status).toBe(403);
  });

  it('deactivates an account and then rejects its login', async () => {
    const admin = await createUser('admin', 'adm.admin@visitatec.test');
    const student = await createUser('student', 'adm.student@visitatec.test');

    const deactivate = await request(app)
      .patch(`/admin/users/${student!.id}/active`)
      .set('Authorization', bearer(admin!.id, 'admin'))
      .send({ isActive: false });

    expect(deactivate.status).toBe(200);
    expect((deactivate.body as { user: ApiUser }).user).toMatchObject({
      id: student!.id,
      isActive: false,
    });

    const login = await request(app).post('/auth/login').send({
      email: 'adm.student@visitatec.test',
      password: 'Password123!',
    });
    expect(login.status).toBe(401);
    expect((login.body as ApiErrorBody).error).toBe('Invalid email or password');

    const me = await request(app)
      .get('/auth/me')
      .set('Authorization', bearer(student!.id, 'student'));
    expect(me.status).toBe(401);
  });

  it('reactivates an account so it can log in again', async () => {
    const admin = await createUser('admin', 'adm.admin@visitatec.test');
    const student = await createUser('student', 'adm.student@visitatec.test');

    await request(app)
      .patch(`/admin/users/${student!.id}/active`)
      .set('Authorization', bearer(admin!.id, 'admin'))
      .send({ isActive: false });

    const reactivate = await request(app)
      .patch(`/admin/users/${student!.id}/active`)
      .set('Authorization', bearer(admin!.id, 'admin'))
      .send({ isActive: true });

    expect(reactivate.status).toBe(200);
    expect((reactivate.body as { user: ApiUser }).user.isActive).toBe(true);

    const login = await request(app).post('/auth/login').send({
      email: 'adm.student@visitatec.test',
      password: 'Password123!',
    });
    expect(login.status).toBe(200);
  });

  it('returns 404 for an unknown user id', async () => {
    const admin = await createUser('admin', 'adm.admin@visitatec.test');

    const response = await request(app)
      .patch('/admin/users/00000000-0000-4000-8000-000000000000/active')
      .set('Authorization', bearer(admin!.id, 'admin'))
      .send({ isActive: false });

    expect(response.status).toBe(404);
  });

  it('rejects an invalid user id or body with 400', async () => {
    const admin = await createUser('admin', 'adm.admin@visitatec.test');

    const badId = await request(app)
      .patch('/admin/users/not-a-uuid/active')
      .set('Authorization', bearer(admin!.id, 'admin'))
      .send({ isActive: false });
    expect(badId.status).toBe(400);

    const badBody = await request(app)
      .patch(`/admin/users/${admin!.id}/active`)
      .set('Authorization', bearer(admin!.id, 'admin'))
      .send({ isActive: 'yes' });
    expect(badBody.status).toBe(400);
  });
});
