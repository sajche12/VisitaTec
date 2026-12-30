import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb } from './client.js';
import { companies, enrollments, users, visits } from './schema.js';

const databaseUrl = process.env.DATABASE_URL;

const FIXTURE_EMAILS = [
  'constraint-coordinator@visitatec.test',
  'constraint-student-a@visitatec.test',
  'constraint-student-b@visitatec.test',
];
const FIXTURE_COMPANY = 'Constraint Test Company';

interface PgError {
  code?: string;
  constraint?: string;
}

/** Awaits a query that must be rejected by PostgreSQL and returns its error. */
async function expectDbError(query: Promise<unknown>): Promise<PgError> {
  try {
    await query;
  } catch (error) {
    const cause = (error as { cause?: PgError }).cause;
    if (cause?.code === undefined) {
      throw error;
    }
    return cause;
  }

  throw new Error('Expected the database to reject the query, but it succeeded');
}

describe.skipIf(databaseUrl === undefined)('database constraints (integration)', () => {
  const db = createDb(databaseUrl ?? '');

  let coordinatorId: string;
  let studentAId: string;
  let studentBId: string;
  let companyId: string;
  let visitId: string;

  const startsAt = new Date('2030-01-10T15:00:00Z');
  const endsAt = new Date('2030-01-10T17:00:00Z');
  const registrationDeadline = new Date('2030-01-05T00:00:00Z');

  async function cleanup() {
    const fixtureVisits = await db
      .select({ id: visits.id })
      .from(visits)
      .where(eq(visits.companyId, companyId));
    const visitIds = fixtureVisits.map((v) => v.id);

    if (visitIds.length > 0) {
      await db.delete(enrollments).where(inArray(enrollments.visitId, visitIds));
    }
    if (companyId !== undefined) {
      await db.delete(visits).where(eq(visits.companyId, companyId));
      await db.delete(companies).where(eq(companies.id, companyId));
    }
    const fixtureUsers = await db
      .select({ id: users.id })
      .from(users)
      .where(inArray(users.email, FIXTURE_EMAILS));
    if (fixtureUsers.length > 0) {
      await db.delete(users).where(
        inArray(
          users.id,
          fixtureUsers.map((u) => u.id),
        ),
      );
    }
  }

  beforeAll(async () => {
    // Remove leftovers from an earlier interrupted run.
    const existingCompanies = await db
      .select({ id: companies.id })
      .from(companies)
      .where(eq(companies.name, FIXTURE_COMPANY));
    if (existingCompanies[0] !== undefined) {
      companyId = existingCompanies[0].id;
      await cleanup();
    }

    const [coordinator] = await db
      .insert(users)
      .values({
        fullName: 'Constraint Coordinator',
        email: FIXTURE_EMAILS[0] ?? '',
        passwordHash: 'not-a-real-hash',
        role: 'coordinator',
      })
      .returning({ id: users.id });
    coordinatorId = coordinator?.id ?? '';

    const [studentA] = await db
      .insert(users)
      .values({
        fullName: 'Constraint Student A',
        email: FIXTURE_EMAILS[1] ?? '',
        universityId: 'T900001',
        passwordHash: 'not-a-real-hash',
        role: 'student',
      })
      .returning({ id: users.id });
    studentAId = studentA?.id ?? '';

    const [studentB] = await db
      .insert(users)
      .values({
        fullName: 'Constraint Student B',
        email: FIXTURE_EMAILS[2] ?? '',
        universityId: 'T900002',
        passwordHash: 'not-a-real-hash',
        role: 'student',
      })
      .returning({ id: users.id });
    studentBId = studentB?.id ?? '';

    const [company] = await db
      .insert(companies)
      .values({
        name: FIXTURE_COMPANY,
        sector: 'Testing',
        createdBy: coordinatorId,
      })
      .returning({ id: companies.id });
    companyId = company?.id ?? '';

    const [visit] = await db
      .insert(visits)
      .values({
        companyId,
        createdBy: coordinatorId,
        title: 'Constraint Test Visit',
        startsAt,
        endsAt,
        registrationDeadline,
        capacity: 2,
      })
      .returning({ id: visits.id });
    visitId = visit?.id ?? '';
  });

  afterAll(async () => {
    await cleanup();
    await db.$pool.end();
  });

  describe('CHECK constraints', () => {
    it('ck_users_student_has_university_id rejects a student without university_id', async () => {
      const error = await expectDbError(
        db.insert(users).values({
          fullName: 'Student Without Carnet',
          email: 'constraint-no-carnet@visitatec.test',
          passwordHash: 'not-a-real-hash',
          role: 'student',
        }),
      );

      expect(error.code).toBe('23514');
      expect(error.constraint).toBe('ck_users_student_has_university_id');
    });

    it('ck_visits_dates rejects ends_at not after starts_at', async () => {
      const error = await expectDbError(
        db.insert(visits).values({
          companyId,
          createdBy: coordinatorId,
          title: 'Invalid dates: ends before start',
          startsAt,
          endsAt: startsAt,
          registrationDeadline,
          capacity: 2,
        }),
      );

      expect(error.code).toBe('23514');
      expect(error.constraint).toBe('ck_visits_dates');
    });

    it('ck_visits_dates rejects registration_deadline after starts_at', async () => {
      const error = await expectDbError(
        db.insert(visits).values({
          companyId,
          createdBy: coordinatorId,
          title: 'Invalid dates: deadline after start',
          startsAt,
          endsAt,
          registrationDeadline: new Date(startsAt.getTime() + 60_000),
          capacity: 2,
        }),
      );

      expect(error.code).toBe('23514');
      expect(error.constraint).toBe('ck_visits_dates');
    });

    it('ck_visits_capacity rejects capacity <= 0', async () => {
      const error = await expectDbError(
        db.insert(visits).values({
          companyId,
          createdBy: coordinatorId,
          title: 'Invalid capacity',
          startsAt,
          endsAt,
          registrationDeadline,
          capacity: 0,
        }),
      );

      expect(error.code).toBe('23514');
      expect(error.constraint).toBe('ck_visits_capacity');
    });

    it('ck_visits_cancel_limit rejects negative cancellation_hours_limit', async () => {
      const error = await expectDbError(
        db.insert(visits).values({
          companyId,
          createdBy: coordinatorId,
          title: 'Invalid cancellation limit',
          startsAt,
          endsAt,
          registrationDeadline,
          capacity: 2,
          cancellationHoursLimit: -1,
        }),
      );

      expect(error.code).toBe('23514');
      expect(error.constraint).toBe('ck_visits_cancel_limit');
    });
  });

  describe('partial unique index uq_enrollments_active_per_student_visit (RF-13)', () => {
    it('rejects a second active enrollment for the same student and visit', async () => {
      const [first] = await db
        .insert(enrollments)
        .values({ visitId, studentId: studentAId, status: 'confirmed' })
        .returning({ id: enrollments.id });

      const error = await expectDbError(
        db.insert(enrollments).values({ visitId, studentId: studentAId, status: 'waitlisted' }),
      );

      expect(error.code).toBe('23505');
      expect(error.constraint).toBe('uq_enrollments_active_per_student_visit');

      await db
        .update(enrollments)
        .set({ status: 'cancelled', cancelledAt: new Date() })
        .where(eq(enrollments.id, first?.id ?? ''));
    });

    it('allows a new active enrollment after the previous one was cancelled', async () => {
      const [reEnrollment] = await db
        .insert(enrollments)
        .values({ visitId, studentId: studentAId, status: 'confirmed' })
        .returning({ id: enrollments.id });

      expect(reEnrollment?.id).toBeDefined();
    });

    it('allows several cancelled enrollments for the same student and visit', async () => {
      const rows = await db
        .insert(enrollments)
        .values([
          { visitId, studentId: studentBId, status: 'cancelled', cancelledAt: new Date() },
          { visitId, studentId: studentBId, status: 'cancelled', cancelledAt: new Date() },
        ])
        .returning({ id: enrollments.id });

      expect(rows).toHaveLength(2);
    });
  });
});
