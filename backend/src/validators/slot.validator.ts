/**
 * Zod schemas for doctor availability slot creation, bulk slot generation, updates, and queries.
 */
import { z } from 'zod';
import { SLOT_STATUSES } from '../config/constants.js';

const isoDateTimeSchema = z
  .string()
  .datetime({ offset: true, message: 'Must be a valid ISO-8601 UTC timestamp (e.g. 2026-12-20T09:00:00Z)' })
  .transform((val) => new Date(val));

export const createSlotSchema = z
  .object({
    startTime: isoDateTimeSchema,
    endTime: isoDateTimeSchema,
  })
  .refine((data) => data.endTime.getTime() > data.startTime.getTime(), {
    path: ['endTime'],
    message: 'End time must be strictly after start time.',
  });

export const bulkCreateSlotsSchema = z
  .object({
    windowStart: isoDateTimeSchema,
    windowEnd: isoDateTimeSchema,
    slotDurationMinutes: z.coerce
      .number()
      .int()
      .min(10, 'Slot duration must be at least 10 minutes')
      .max(240, 'Slot duration cannot exceed 240 minutes'),
    skipOverlaps: z.boolean().default(false),
  })
  .refine((data) => data.windowEnd.getTime() > data.windowStart.getTime(), {
    path: ['windowEnd'],
    message: 'Window end must be strictly after window start.',
  });

export const updateSlotSchema = z
  .object({
    startTime: isoDateTimeSchema.optional(),
    endTime: isoDateTimeSchema.optional(),
    status: z.enum(['available', 'blocked']).optional(),
  })
  .refine((data) => data.startTime !== undefined || data.endTime !== undefined || data.status !== undefined, {
    message: 'Provide at least one field to update.',
  });

export const listSlotsQuerySchema = z.object({
  status: z.enum(SLOT_STATUSES).optional(),
  from: isoDateTimeSchema.optional(),
  to: isoDateTimeSchema.optional(),
});

export type CreateSlotInput = z.infer<typeof createSlotSchema>;
export type BulkCreateSlotsInput = z.infer<typeof bulkCreateSlotsSchema>;
export type UpdateSlotInput = z.infer<typeof updateSlotSchema>;
export type ListSlotsQuery = z.infer<typeof listSlotsQuerySchema>;
