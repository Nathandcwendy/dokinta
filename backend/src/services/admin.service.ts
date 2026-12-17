/**
 * Business logic for Admin platform oversight: metrics overview, doctor verification, and user status control (ADR-008).
 */
import { BusinessRuleError, NotFoundError } from '../errors/AppError.js';
import { appointmentRepository } from '../repositories/appointment.repository.js';
import { providerProfileRepository } from '../repositories/providerProfile.repository.js';
import { toPublicUser, userRepository } from '../repositories/user.repository.js';
import { buildPaginationMeta, getPaginationOffset } from '../utils/pagination.js';
import {
  type AdminListDoctorsQuery,
  type AdminListUsersQuery,
  type AdminUpdateDoctorVerificationInput,
  type AdminUpdateUserStatusInput,
} from '../validators/admin.validator.js';

export const adminService = {
  /** Returns platform-wide counts, booking status breakdown, and fee aggregations. */
  async getOverview() {
    return appointmentRepository.getAdminPlatformOverview();
  },

  /** Paginated list of doctor profiles for Admin review & verification. */
  async listDoctors(query: AdminListDoctorsQuery) {
    const offset = getPaginationOffset(query.page, query.limit);
    const { items, total } = await providerProfileRepository.listForAdmin({
      verificationStatus: query.verificationStatus,
      q: query.q,
      limit: query.limit,
      offset,
    });

    return {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  },

  /** Updates a doctor's verification status (`pending`, `verified`, or `suspended`). */
  async updateDoctorVerification(
    adminUserId: number,
    doctorProfileId: number,
    input: AdminUpdateDoctorVerificationInput,
  ) {
    const existing = await providerProfileRepository.findById(doctorProfileId);
    if (!existing) {
      throw new NotFoundError('Doctor profile not found.', 'DOCTOR_NOT_FOUND');
    }

    const updated = await providerProfileRepository.updateById(doctorProfileId, {
      verificationStatus: input.verificationStatus,
      verifiedBy: input.verificationStatus === 'verified' ? adminUserId : existing.verifiedBy,
      verifiedAt: input.verificationStatus === 'verified' ? new Date() : existing.verifiedAt,
    });

    return updated;
  },

  /** Paginated user directory filterable by role, active state, and search keyword. */
  async listUsers(query: AdminListUsersQuery) {
    const offset = getPaginationOffset(query.page, query.limit);
    const { items, total } = await userRepository.listPaginated({
      role: query.role,
      isActive: query.isActive,
      q: query.q,
      limit: query.limit,
      offset,
    });

    return {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  },

  /** Activates or deactivates a user account while preventing an admin from locking themselves out. */
  async updateUserStatus(
    adminUserId: number,
    targetUserId: number,
    input: AdminUpdateUserStatusInput,
  ) {
    if (adminUserId === targetUserId && !input.isActive) {
      throw new BusinessRuleError(
        'You cannot deactivate your own admin account.',
        'CANNOT_DEACTIVATE_SELF',
      );
    }

    const existing = await userRepository.findById(targetUserId);
    if (!existing) {
      throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
    }

    const updated = await userRepository.updateById(targetUserId, {
      isActive: input.isActive,
    });

    if (!updated) {
      throw new NotFoundError('User account not found.', 'USER_NOT_FOUND');
    }

    return toPublicUser(updated);
  },
};
