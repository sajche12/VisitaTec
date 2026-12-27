import * as argon2 from 'argon2';
import { eq } from 'drizzle-orm';
import type { Database } from './client.js';
import { companies, users } from './schema.js';
import { SEED_COMPANIES, SEED_PASSWORD, SEED_USERS } from './seed-data.js';

export interface SeedSummary {
  usersCreated: number;
  companiesCreated: number;
  usersSkipped: number;
  companiesSkipped: number;
}

/**
 * Inserts the fictional accounts and companies from `seed-data.ts`.
 * Idempotent: rows that already exist (matched by email or company name)
 * are left untouched, so it can run repeatedly against the same database.
 */
export async function seed(db: Database): Promise<SeedSummary> {
  const summary: SeedSummary = {
    usersCreated: 0,
    companiesCreated: 0,
    usersSkipped: 0,
    companiesSkipped: 0,
  };

  const passwordHash = await argon2.hash(SEED_PASSWORD);

  for (const user of SEED_USERS) {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, user.email));

    if (existing.length > 0) {
      summary.usersSkipped += 1;
      continue;
    }

    await db.insert(users).values({
      fullName: user.fullName,
      email: user.email,
      ...(user.universityId === undefined ? {} : { universityId: user.universityId }),
      passwordHash,
      role: user.role,
    });
    summary.usersCreated += 1;
  }

  for (const company of SEED_COMPANIES) {
    const existing = await db
      .select({ id: companies.id })
      .from(companies)
      .where(eq(companies.name, company.name));

    if (existing.length > 0) {
      summary.companiesSkipped += 1;
      continue;
    }

    const [creator] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, company.createdByEmail));

    if (creator === undefined) {
      throw new Error(
        `Seed company "${company.name}" references unknown user ${company.createdByEmail}`,
      );
    }

    await db.insert(companies).values({
      name: company.name,
      sector: company.sector,
      address: company.address,
      contactName: company.contactName,
      contactEmail: company.contactEmail,
      contactPhone: company.contactPhone,
      createdBy: creator.id,
    });
    summary.companiesCreated += 1;
  }

  return summary;
}
