/**
 * Zod schemas for consultation services CRUD and public service search.
 */
import { z } from 'zod';
import { DEFAULT_CURRENCY, SERVICE_CONSULTATION_MODES } from '../config/constants.js';
import { paginationQuerySchema } from './common.validator.js';

export const createServiceSchema = z.object({
  title: z.string().trim().min(3, 'Service title must be at least 3 characters').max(150),
  description: z.string().trim().max(2000).optional().nullable(),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(10, 'Duration must be at least 10 minutes')
    .max(240, 'Duration cannot exceed 240 minutes'),
  feeAmount: z.coerce
    .number()
    .min(0, 'Consultation fee cannot be negative')
    .max(99999999.99)
    .transform((n) => n.toFixed(2)),
  currency: z
    .string()
    .trim()
    .length(3, 'Currency must be a 3-letter ISO code (e.g., NGN)')
    .toUpperCase()
    .default(DEFAULT_CURRENCY),
  consultationMode: z.enum(SERVICE_CONSULTATION_MODES).default('both'),
  isActive: z.boolean().default(true),
});

export const updateServiceSchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    durationMinutes: z.coerce.number().int().min(10).max(240).optional(),
    feeAmount: z.coerce
      .number()
      .min(0)
      .max(99999999.99)
      .transform((n) => n.toFixed(2))
      .optional(),
    currency: z.string().trim().length(3).toUpperCase().optional(),
    consultationMode: z.enum(SERVICE_CONSULTATION_MODES).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: 'Provide at least one field to update.',
  });

export const searchServicesQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  specialtyId: z.coerce.number().int().positive().optional(),
  doctorId: z.coerce.number().int().positive().optional(),
  mode: z.enum(SERVICE_CONSULTATION_MODES).optional(),
  minFee: z.coerce.number().min(0).optional(),
  maxFee: z.coerce.number().min(0).optional(),
  sort: z.enum(['fee_asc', 'fee_desc', 'newest']).default('fee_asc'),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type SearchServicesQuery = z.infer<typeof searchServicesQuerySchema>;
