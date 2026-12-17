/**
 * Formatting helpers for currency, dates/times, consultation modes, and cancellation window checks.
 */
import {
  type AppointmentConsultationMode,
  type ServiceConsultationMode,
  type UserRole,
} from '../types/api';

const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

/** Formats consultation fees with currency symbol (defaults to NGN). */
export function formatFee(amount: string | number | null | undefined, currency = 'NGN'): string {
  if (amount === null || amount === undefined || amount === '') {
    return 'Fee TBD';
  }
  const numeric = typeof amount === 'string' ? Number(amount) : amount;
  if (Number.isNaN(numeric)) return `${currency} ${amount}`;

  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currency || 'NGN',
      maximumFractionDigits: 0,
    }).format(numeric);
  } catch {
    return `${currency} ${numeric.toLocaleString()}`;
  }
}

/** Formats an ISO timestamp into a readable local date & time string. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/** Formats an ISO timestamp into a concise time window (e.g. "09:00 AM – 09:30 AM"). */
export function formatTimeRange(startIso: string, endIso: string): string {
  const fmt = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${fmt.format(new Date(startIso))} – ${fmt.format(new Date(endIso))}`;
}

/** Formats an ISO date into a clean calendar date header. */
export function formatDateHeading(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(iso));
}

/** Returns a user-friendly label for service or appointment consultation modes. */
export function formatConsultationMode(
  mode: ServiceConsultationMode | AppointmentConsultationMode,
): string {
  switch (mode) {
    case 'in_person':
      return 'In-Person Clinic';
    case 'online':
      return 'Online Consultation';
    case 'both':
      return 'In-Person & Online';
  }
}

/** Checks whether a patient is still outside the 2-hour cancellation cutoff (ADR-011). */
export function isWithinPatientCancellationWindow(startIso: string, now = Date.now()): boolean {
  return new Date(startIso).getTime() - now >= TWO_HOURS_MS;
}

/** Returns the default home path for a signed-in user's role (ADR-017). */
export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case 'patient':
      return '/patient/appointments';
    case 'doctor':
      return '/doctor/dashboard';
    case 'admin':
      return '/admin/dashboard';
  }
}
