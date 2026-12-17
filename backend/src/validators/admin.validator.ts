/**
 * Zod schemas for Admin oversight endpoints (doctor verification and user status management).
 */
import { z } from 'zod';
import { USER_ROLES, VERIFICATION_STATUSES } from '../config/constants.js';
import { paginationQuerySchema } from './common.validator.js';

export const adminListDoctorsQuerySchema = paginationQuerySchema.extend({
  verificationStatus: z.enum(VERIFICATION_STATUSES).optional(),
  q: z.string().trim().max(120).optional(),
});

export const adminUpdateDoctorVerificationSchema = z.object({
  verificationStatus: z.enum(VERIFICATION_STATUSES),
});

export const adminListUsersQuerySchema = paginationQuerySchema.extend({
  role: z.enum(USER_ROLES).optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  q: z.string().trim().max(120).optional(),
});

export const adminUpdateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export type AdminListDoctorsQuery = z.infer<typeof adminListDoctorsQuerySchema>;
export type AdminUpdateDoctorVerificationInput = z.infer<
  typeof adminUpdateDoctorVerificationSchema
>;
export type AdminListUsersQuery = z.infer<typeof adminListUsersQuerySchema>;
export type AdminUpdateUserStatusInput = z.infer<typeof adminUpdateUserStatusSchema>;
