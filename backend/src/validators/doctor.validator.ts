/**
 * Zod schemas for doctor profile management and public doctor discovery queries.
 */
import { z } from 'zod';
import { SERVICE_CONSULTATION_MODES } from '../config/constants.js';
import { paginationQuerySchema } from './common.validator.js';

export const upsertDoctorProfileSchema = z.object({
  licenseNumber: z.string().trim().min(3, 'License number is required').max(80),
  qualifications: z.string().trim().min(2, 'Qualifications are required').max(255),
  yearsOfExperience: z.coerce.number().int().min(0).max(80).default(0),
  bio: z.string().trim().max(2000).optional().nullable(),
  clinicName: z.string().trim().max(150).optional().nullable(),
  clinicAddress: z.string().trim().max(255).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  specialtyIds: z
    .array(z.coerce.number().int().positive())
    .min(1, 'Select at least one medical specialty')
    .max(10)
    .transform((ids) => Array.from(new Set(ids))),
});

export const searchDoctorsQuerySchema = paginationQuerySchema.extend({
  q: z.string().trim().max(120).optional(),
  specialtyId: z.coerce.number().int().positive().optional(),
  city: z.string().trim().max(100).optional(),
  mode: z.enum(SERVICE_CONSULTATION_MODES).optional(),
  minFee: z.coerce.number().min(0).optional(),
  maxFee: z.coerce.number().min(0).optional(),
  availableOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  sort: z.enum(['fee_asc', 'fee_desc', 'experience_desc', 'newest']).default('experience_desc'),
});

export type UpsertDoctorProfileInput = z.infer<typeof upsertDoctorProfileSchema>;
export type SearchDoctorsQuery = z.infer<typeof searchDoctorsQuerySchema>;
