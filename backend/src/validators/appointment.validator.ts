/**
 * Zod schemas for appointment booking, filtering, doctor status updates, and cancellation.
 */
import { z } from 'zod';
import {
  APPOINTMENT_CONSULTATION_MODES,
  APPOINTMENT_STATUSES,
} from '../config/constants.js';
import { paginationQuerySchema } from './common.validator.js';

export const createAppointmentSchema = z.object({
  serviceId: z.coerce.number().int().positive('A valid service ID is required'),
  availabilitySlotId: z.coerce.number().int().positive('A valid availability slot ID is required'),
  consultationMode: z.enum(APPOINTMENT_CONSULTATION_MODES),
  patientNotes: z.string().trim().max(1000).optional().nullable(),
});

export const listAppointmentsQuerySchema = paginationQuerySchema.extend({
  status: z.enum(APPOINTMENT_STATUSES).optional(),
  timeframe: z.enum(['upcoming', 'past']).optional(),
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(['confirmed', 'completed']),
  meetingLink: z
    .string()
    .trim()
    .url('Meeting link must be a valid URL (e.g., https://meet.google.com/...)')
    .max(500)
    .optional()
    .nullable(),
});

export const cancelAppointmentSchema = z.object({
  cancellationReason: z.string().trim().max(500).optional().nullable(),
});

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type ListAppointmentsQuery = z.infer<typeof listAppointmentsQuerySchema>;
export type UpdateAppointmentStatusInput = z.infer<typeof updateAppointmentStatusSchema>;
export type CancelAppointmentInput = z.infer<typeof cancelAppointmentSchema>;
