import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb } from './client.js';
import { companies, users } from './schema.js';
import { seed } from './seed.js';
import { SEED_COMPANIES, SEED_USERS } from './seed-data.js';
import * as argon2 from 'argon2';
import { eq } from 'drizzle-orm';

const databaseUrl = process.env.DATABASE_URL;

describe.skipIf(databaseUrl === undefined)('seed (integration)', () => {
  const db = createDb(databaseUrl ?? '');

  beforeAll(async () => {
    const emails = SEED_USERS.map((user) => user.email);
    const names = SEED_COMPANIES.map((company) => company.name);
    for (const name of names) {
      await db.delete(companies).where(eq(companies.name, name));
    }
    for (const email of emails) {
      await db.delete(users).where(eq(users.email, email));
    }
  });

  afterAll(async () => {
    await db.$pool.end();
  });

  it('creates the fictional users and companies', async () => {
    const first = await seed(db);

    expect(first.usersCreated).toBe(SEED_USERS.length);
    expect(first.companiesCreated).toBe(SEED_COMPANIES.length);
    expect(first.usersSkipped).toBe(0);
    expect(first.companiesSkipped).toBe(0);

    const admin = await db.select().from(users).where(eq(users.email, 'admin@visitatec.test'));
    expect(admin).toHaveLength(1);
    expect(admin[0]?.role).toBe('admin');

    const student = await db
      .select()
      .from(users)
      .where(eq(users.email, 'estudiante1@visitatec.test'));
    expect(student[0]?.universityId).toBe('20260001');
    expect(await argon2.verify(student[0]?.passwordHash ?? '', 'Password123!')).toBe(true);
  });

  it('is idempotent on a second run', async () => {
    const second = await seed(db);

    expect(second.usersCreated).toBe(0);
    expect(second.companiesCreated).toBe(0);
    expect(second.usersSkipped).toBe(SEED_USERS.length);
    expect(second.companiesSkipped).toBe(SEED_COMPANIES.length);

    const seedEmails = new Set(SEED_USERS.map((user) => user.email));
    const allUsers = await db.select().from(users);
    expect(allUsers.filter((u) => seedEmails.has(u.email))).toHaveLength(SEED_USERS.length);
  });
});
