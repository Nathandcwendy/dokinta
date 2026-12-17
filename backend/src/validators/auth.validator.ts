/**
 * Zod schemas validating authentication registration, login, and profile-update payloads.
 * Public registration restricts `role` strictly to `patient` or `doctor` (ADR-008).
 */
import { z } from 'zod';
import { PUBLIC_REGISTER_ROLES } from '../config/constants.js';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please provide a valid email address').max(255).toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(72, 'Password cannot exceed 72 characters'),
  phone: z.string().trim().min(7).max(30).optional().nullable(),
  role: z.enum(PUBLIC_REGISTER_ROLES).default('patient'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateMeSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().min(7).max(30).nullable().optional(),
  })
  .refine((data) => data.fullName !== undefined || data.phone !== undefined, {
    message: 'Provide at least one field to update.',
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateMeInput = z.infer<typeof updateMeSchema>;
