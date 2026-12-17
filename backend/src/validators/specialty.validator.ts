/**
 * Zod validation schemas for Admin specialty catalog management.
 */
import { z } from 'zod';

export const createSpecialtySchema = z.object({
  name: z.string().trim().min(2, 'Specialty name must be at least 2 characters').max(100),
  description: z.string().trim().max(255).optional().nullable(),
});

export const updateSpecialtySchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(255).nullable().optional(),
  })
  .refine((data) => data.name !== undefined || data.description !== undefined, {
    message: 'Provide at least one field to update.',
  });

export type CreateSpecialtyInput = z.infer<typeof createSpecialtySchema>;
export type UpdateSpecialtyInput = z.infer<typeof updateSpecialtySchema>;
