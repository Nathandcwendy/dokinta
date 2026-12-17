/**
 * Drizzle ORM MySQL schema defining all 7 normalized Dokinta tables, relations,
 * constraints, indexes, and the generated `active_slot_id` double-booking guard (ADR-012, ADR-013).
 */
import { type SQL, relations, sql } from 'drizzle-orm';
import {
  boolean,
  char,
  datetime,
  decimal,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';

export const users = mysqlTable(
  'users',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    fullName: varchar('full_name', { length: 120 }).notNull(),
    email: varchar('email', { length: 255 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 30 }),
    role: mysqlEnum('role', ['patient', 'doctor', 'admin']).notNull().default('patient'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex('uq_users_email').on(table.email),
    index('idx_users_role').on(table.role),
  ],
);

export const providerProfiles = mysqlTable(
  'provider_profiles',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    userId: int('user_id', { unsigned: true })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    licenseNumber: varchar('license_number', { length: 80 }).notNull(),
    qualifications: varchar('qualifications', { length: 255 }).notNull(),
    yearsOfExperience: smallint('years_of_experience', { unsigned: true }).notNull().default(0),
    bio: text('bio'),
    clinicName: varchar('clinic_name', { length: 150 }),
    clinicAddress: varchar('clinic_address', { length: 255 }),
    city: varchar('city', { length: 100 }),
    verificationStatus: mysqlEnum('verification_status', ['pending', 'verified', 'suspended'])
      .notNull()
      .default('pending'),
    verifiedBy: int('verified_by', { unsigned: true }).references(() => users.id, {
      onDelete: 'set null',
    }),
    verifiedAt: datetime('verified_at', { mode: 'date' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex('uq_provider_user').on(table.userId),
    uniqueIndex('uq_provider_license').on(table.licenseNumber),
    index('idx_provider_verification_city').on(table.verificationStatus, table.city),
  ],
);

export const specialties = mysqlTable(
  'specialties',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    slug: varchar('slug', { length: 120 }).notNull(),
    description: varchar('description', { length: 255 }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('uq_specialties_name').on(table.name),
    uniqueIndex('uq_specialties_slug').on(table.slug),
  ],
);

export const providerSpecialties = mysqlTable(
  'provider_specialties',
  {
    providerProfileId: int('provider_profile_id', { unsigned: true })
      .notNull()
      .references(() => providerProfiles.id, { onDelete: 'cascade' }),
    specialtyId: int('specialty_id', { unsigned: true })
      .notNull()
      .references(() => specialties.id, { onDelete: 'restrict' }),
  },
  (table) => [
    primaryKey({ columns: [table.providerProfileId, table.specialtyId] }),
    index('idx_ps_specialty').on(table.specialtyId),
  ],
);

export const services = mysqlTable(
  'services',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    providerProfileId: int('provider_profile_id', { unsigned: true })
      .notNull()
      .references(() => providerProfiles.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 150 }).notNull(),
    description: text('description'),
    durationMinutes: smallint('duration_minutes', { unsigned: true }).notNull(),
    feeAmount: decimal('fee_amount', { precision: 10, scale: 2 }).notNull(),
    currency: char('currency', { length: 3 }).notNull().default('NGN'),
    consultationMode: mysqlEnum('consultation_mode', ['in_person', 'online', 'both'])
      .notNull()
      .default('both'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    index('idx_services_provider_active').on(table.providerProfileId, table.isActive),
    index('idx_services_fee').on(table.feeAmount),
  ],
);

export const availabilitySlots = mysqlTable(
  'availability_slots',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    providerProfileId: int('provider_profile_id', { unsigned: true })
      .notNull()
      .references(() => providerProfiles.id, { onDelete: 'cascade' }),
    startTime: datetime('start_time', { mode: 'date' }).notNull(),
    endTime: datetime('end_time', { mode: 'date' }).notNull(),
    status: mysqlEnum('status', ['available', 'booked', 'blocked']).notNull().default('available'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex('uq_slot_provider_start_end').on(
      table.providerProfileId,
      table.startTime,
      table.endTime,
    ),
    index('idx_slot_provider_status_start').on(
      table.providerProfileId,
      table.status,
      table.startTime,
    ),
  ],
);

export const appointments = mysqlTable(
  'appointments',
  {
    id: int('id', { unsigned: true }).autoincrement().primaryKey(),
    patientId: int('patient_id', { unsigned: true })
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    providerProfileId: int('provider_profile_id', { unsigned: true })
      .notNull()
      .references(() => providerProfiles.id, { onDelete: 'restrict' }),
    serviceId: int('service_id', { unsigned: true })
      .notNull()
      .references(() => services.id, { onDelete: 'restrict' }),
    availabilitySlotId: int('availability_slot_id', { unsigned: true })
      .notNull()
      .references(() => availabilitySlots.id, { onDelete: 'restrict' }),
    // Database-level double-booking guard: non-NULL only while booking is active,
    // allowing multiple historical cancelled rows on a slot but at most one active booking.
    activeSlotId: int('active_slot_id', { unsigned: true }).generatedAlwaysAs(
      (): SQL => sql`IF(\`status\` IN ('pending', 'confirmed'), \`availability_slot_id\`, NULL)`,
      { mode: 'stored' },
    ),
    consultationMode: mysqlEnum('consultation_mode', ['in_person', 'online']).notNull(),
    startTime: datetime('start_time', { mode: 'date' }).notNull(),
    endTime: datetime('end_time', { mode: 'date' }).notNull(),
    feeAmount: decimal('fee_amount', { precision: 10, scale: 2 }).notNull(),
    currency: char('currency', { length: 3 }).notNull().default('NGN'),
    status: mysqlEnum('status', ['pending', 'confirmed', 'completed', 'cancelled'])
      .notNull()
      .default('pending'),
    patientNotes: text('patient_notes'),
    meetingLink: varchar('meeting_link', { length: 500 }),
    cancellationReason: varchar('cancellation_reason', { length: 500 }),
    cancelledBy: int('cancelled_by', { unsigned: true }).references(() => users.id, {
      onDelete: 'set null',
    }),
    cancelledAt: datetime('cancelled_at', { mode: 'date' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
  },
  (table) => [
    uniqueIndex('uq_appointments_active_slot').on(table.activeSlotId),
    index('idx_appt_patient_status_start').on(table.patientId, table.status, table.startTime),
    index('idx_appt_provider_status_start').on(
      table.providerProfileId,
      table.status,
      table.startTime,
    ),
    index('idx_appt_slot').on(table.availabilitySlotId),
  ],
);

/* -------------------------------------------------------------------------- */
/* Drizzle Relational Metadata                                                */
/* -------------------------------------------------------------------------- */

export const usersRelations = relations(users, ({ one, many }) => ({
  providerProfile: one(providerProfiles, {
    fields: [users.id],
    references: [providerProfiles.userId],
  }),
  patientAppointments: many(appointments),
}));

export const providerProfilesRelations = relations(providerProfiles, ({ one, many }) => ({
  user: one(users, {
    fields: [providerProfiles.userId],
    references: [users.id],
  }),
  providerSpecialties: many(providerSpecialties),
  services: many(services),
  availabilitySlots: many(availabilitySlots),
  appointments: many(appointments),
}));

export const specialtiesRelations = relations(specialties, ({ many }) => ({
  providerSpecialties: many(providerSpecialties),
}));

export const providerSpecialtiesRelations = relations(providerSpecialties, ({ one }) => ({
  providerProfile: one(providerProfiles, {
    fields: [providerSpecialties.providerProfileId],
    references: [providerProfiles.id],
  }),
  specialty: one(specialties, {
    fields: [providerSpecialties.specialtyId],
    references: [specialties.id],
  }),
}));

export const servicesRelations = relations(services, ({ one, many }) => ({
  providerProfile: one(providerProfiles, {
    fields: [services.providerProfileId],
    references: [providerProfiles.id],
  }),
  appointments: many(appointments),
}));

export const availabilitySlotsRelations = relations(availabilitySlots, ({ one, many }) => ({
  providerProfile: one(providerProfiles, {
    fields: [availabilitySlots.providerProfileId],
    references: [providerProfiles.id],
  }),
  appointments: many(appointments),
}));

export const appointmentsRelations = relations(appointments, ({ one }) => ({
  patient: one(users, {
    fields: [appointments.patientId],
    references: [users.id],
  }),
  providerProfile: one(providerProfiles, {
    fields: [appointments.providerProfileId],
    references: [providerProfiles.id],
  }),
  service: one(services, {
    fields: [appointments.serviceId],
    references: [services.id],
  }),
  availabilitySlot: one(availabilitySlots, {
    fields: [appointments.availabilitySlotId],
    references: [availabilitySlots.id],
  }),
}));

export type UserRecord = typeof users.$inferSelect;
export type NewUserRecord = typeof users.$inferInsert;
export type ProviderProfileRecord = typeof providerProfiles.$inferSelect;
export type SpecialtyRecord = typeof specialties.$inferSelect;
export type ServiceRecord = typeof services.$inferSelect;
export type AvailabilitySlotRecord = typeof availabilitySlots.$inferSelect;
export type AppointmentRecord = typeof appointments.$inferSelect;
