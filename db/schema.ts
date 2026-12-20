import {
  boolean,
  date,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'

export const students = pgTable('students', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  email: text().notNull().default(''),
  phone: text().notNull().default(''),
  birthDate: date('birth_date').notNull(),
  belt: text().notNull(),
  degree: integer().notNull().default(0),
  active: boolean().notNull().default(true),
  gradedOn: date('graded_on'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const sessions = pgTable(
  'sessions',
  {
    id: uuid().primaryKey().defaultRandom(),
    day: date().notNull(),
    className: text('class_name').notNull(),
    updatedBy: text('updated_by').notNull(),
  },
  (table) => [unique().on(table.day, table.className)],
)

export const attendance = pgTable(
  'attendance',
  {
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sessions.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id),
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.studentId] })],
)

export const promotions = pgTable('promotions', {
  id: uuid().primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id),
  previousBelt: text('previous_belt').notNull(),
  previousDegree: integer('previous_degree').notNull(),
  belt: text().notNull(),
  degree: integer().notNull(),
  day: date().notNull(),
  notes: text().notNull().default(''),
  recordedBy: text('recorded_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const entries = pgTable('entries', {
  id: uuid().primaryKey().defaultRandom(),
  studentId: uuid('student_id').references(() => students.id),
  description: text().notNull(),
  kind: text().notNull(),
  category: text().notNull(),
  cents: integer().notNull(),
  dueOn: date('due_on').notNull(),
  settledOn: date('settled_on'),
  status: text().notNull(),
  updatedBy: text('updated_by').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})
