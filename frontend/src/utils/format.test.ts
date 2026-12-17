/**
 * Unit tests for frontend formatting, role routing, and 2-hour patient cancellation cutoff helpers.
 */
import { describe, expect, it } from 'vitest';
import {
  formatConsultationMode,
  getRoleHomePath,
  isWithinPatientCancellationWindow,
} from './format';

describe('frontend format & domain helpers', () => {
  it('routes each role to its dedicated portal home path', () => {
    expect(getRoleHomePath('patient')).toBe('/patient/appointments');
    expect(getRoleHomePath('doctor')).toBe('/doctor/dashboard');
    expect(getRoleHomePath('admin')).toBe('/admin/dashboard');
  });

  it('enforces the 2-hour patient cancellation window accurately', () => {
    const now = Date.now();
    const inNinetyMins = new Date(now + 90 * 60 * 1000).toISOString();
    const inThreeHours = new Date(now + 3 * 60 * 60 * 1000).toISOString();

    expect(isWithinPatientCancellationWindow(inNinetyMins, now)).toBe(false);
    expect(isWithinPatientCancellationWindow(inThreeHours, now)).toBe(true);
  });

  it('formats consultation mode labels clearly', () => {
    expect(formatConsultationMode('in_person')).toBe('In-Person Clinic');
    expect(formatConsultationMode('online')).toBe('Online Consultation');
    expect(formatConsultationMode('both')).toBe('In-Person & Online');
  });
});
