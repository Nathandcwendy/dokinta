/**
 * Domain-wide constants shared across services, validators, and database utilities.
 */

export const BCRYPT_SALT_ROUNDS = 12;

/** Patients cannot cancel an appointment within 2 hours of its scheduled start time (ADR-011). */
export const PATIENT_CANCELLATION_CUTOFF_HOURS = 2;
export const PATIENT_CANCELLATION_CUTOFF_MS = PATIENT_CANCELLATION_CUTOFF_HOURS * 60 * 60 * 1000;

export const DEFAULT_CURRENCY = 'NGN';
export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_LIMIT = 12;
export const MAX_PAGE_LIMIT = 50;

/** Upper bound on slots generated in a single bulk request to prevent accidental abuse. */
export const MAX_BULK_SLOTS_PER_REQUEST = 48;

export const USER_ROLES = ['patient', 'doctor', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const PUBLIC_REGISTER_ROLES = ['patient', 'doctor'] as const;
export type PublicRegisterRole = (typeof PUBLIC_REGISTER_ROLES)[number];

export const VERIFICATION_STATUSES = ['pending', 'verified', 'suspended'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const SERVICE_CONSULTATION_MODES = ['in_person', 'online', 'both'] as const;
export type ServiceConsultationMode = (typeof SERVICE_CONSULTATION_MODES)[number];

export const APPOINTMENT_CONSULTATION_MODES = ['in_person', 'online'] as const;
export type AppointmentConsultationMode = (typeof APPOINTMENT_CONSULTATION_MODES)[number];

export const SLOT_STATUSES = ['available', 'booked', 'blocked'] as const;
export type SlotStatus = (typeof SLOT_STATUSES)[number];

export const APPOINTMENT_STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

/**
 * Non-1, non-round starting AUTO_INCREMENT offsets for sensitive tables (ADR-013)
 * so sequential integer IDs do not casually expose record counts.
 */
export const TABLE_AUTO_INCREMENT_OFFSETS = {
  specialties: 101,
  users: 10481,
  provider_profiles: 20731,
  services: 30641,
  availability_slots: 40911,
  appointments: 51291,
} as const;
