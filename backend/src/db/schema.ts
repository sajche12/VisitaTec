import { sql } from 'drizzle-orm';
import {
  bigserial,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const userRoleEnum = pgEnum('user_role', ['student', 'coordinator', 'admin']);

export type UserRole = (typeof userRoleEnum.enumValues)[number];

export const visitStatusEnum = pgEnum('visit_status', [
  'draft',
  'published',
  'closed',
  'finished',
  'cancelled',
]);

export const enrollmentStatusEnum = pgEnum('enrollment_status', [
  'confirmed',
  'waitlisted',
  'cancelled',
  'attended',
  'absent',
]);

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fullName: varchar('full_name', { length: 150 }).notNull(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    universityId: varchar('university_id', { length: 20 }).unique(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    role: userRoleEnum('role').notNull().default('student'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'ck_users_student_has_university_id',
      sql`${t.role} <> 'student' OR ${t.universityId} IS NOT NULL`,
    ),
  ],
);

export const companies = pgTable('companies', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 150 }).notNull().unique(),
  sector: varchar('sector', { length: 100 }).notNull(),
  address: varchar('address', { length: 255 }),
  contactName: varchar('contact_name', { length: 150 }),
  contactEmail: varchar('contact_email', { length: 255 }),
  contactPhone: varchar('contact_phone', { length: 30 }),
  isActive: boolean('is_active').notNull().default(true),
  createdBy: uuid('created_by')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const visits = pgTable(
  'visits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    companyId: uuid('company_id')
      .notNull()
      .references(() => companies.id),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => users.id),
    title: varchar('title', { length: 150 }).notNull(),
    description: text('description'),
    requirements: text('requirements'),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    registrationDeadline: timestamp('registration_deadline', { withTimezone: true }).notNull(),
    capacity: integer('capacity').notNull(),
    cancellationHoursLimit: integer('cancellation_hours_limit').notNull().default(24),
    status: visitStatusEnum('status').notNull().default('draft'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('ix_visits_status_starts_at').on(t.status, t.startsAt),
    index('ix_visits_created_by').on(t.createdBy),
    index('ix_visits_company_id').on(t.companyId),
    check(
      'ck_visits_dates',
      sql`${t.endsAt} > ${t.startsAt} AND ${t.registrationDeadline} <= ${t.startsAt}`,
    ),
    check('ck_visits_capacity', sql`${t.capacity} > 0`),
    check('ck_visits_cancel_limit', sql`${t.cancellationHoursLimit} >= 0`),
  ],
);

export const enrollments = pgTable(
  'enrollments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    visitId: uuid('visit_id')
      .notNull()
      .references(() => visits.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => users.id),
    status: enrollmentStatusEnum('status').notNull(),
    requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    attendanceMarkedBy: uuid('attendance_marked_by').references(() => users.id),
    attendanceMarkedAt: timestamp('attendance_marked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('uq_enrollments_active_per_student_visit')
      .on(t.visitId, t.studentId)
      .where(sql`${t.status} <> 'cancelled'`),
    index('ix_enrollments_visit_status_requested').on(t.visitId, t.status, t.requestedAt),
    index('ix_enrollments_student_status').on(t.studentId, t.status),
  ],
);

export const auditLog = pgTable(
  'audit_log',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    actorId: uuid('actor_id').references(() => users.id),
    action: varchar('action', { length: 60 }).notNull(),
    entity: varchar('entity', { length: 40 }).notNull(),
    entityId: uuid('entity_id').notNull(),
    details: jsonb('details'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('ix_audit_log_entity').on(t.entity, t.entityId),
    index('ix_audit_log_created_at').on(t.createdAt),
  ],
);
