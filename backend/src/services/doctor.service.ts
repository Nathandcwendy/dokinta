/**
 * Business logic for doctor profile onboarding/editing, public doctor discovery, and doctor dashboard KPIs.
 */
import { db } from '../db/client.js';
import {
  BusinessRuleError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../errors/AppError.js';
import { providerProfileRepository } from '../repositories/providerProfile.repository.js';
import { serviceRepository } from '../repositories/service.repository.js';
import { slotRepository } from '../repositories/slot.repository.js';
import { specialtyRepository } from '../repositories/specialty.repository.js';
import { buildPaginationMeta, getPaginationOffset } from '../utils/pagination.js';
import {
  type SearchDoctorsQuery,
  type UpsertDoctorProfileInput,
} from '../validators/doctor.validator.js';

export const doctorService = {
  /**
   * Public paginated search over verified doctors with filters and SQL fee/slot aggregations.
   */
  async searchPublicDoctors(query: SearchDoctorsQuery) {
    if (query.minFee !== undefined && query.maxFee !== undefined && query.minFee > query.maxFee) {
      throw new ValidationError('Minimum fee cannot exceed maximum fee.', [
        { field: 'minFee', message: 'minFee must be less than or equal to maxFee' },
      ]);
    }

    const offset = getPaginationOffset(query.page, query.limit);
    const { items, total } = await providerProfileRepository.searchVerifiedDoctors({
      q: query.q,
      specialtyId: query.specialtyId,
      city: query.city,
      mode: query.mode,
      minFee: query.minFee,
      maxFee: query.maxFee,
      availableOnly: query.availableOnly,
      sort: query.sort,
      limit: query.limit,
      offset,
    });

    return {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  },

  /**
   * Loads full public profile, specialties, active services, and upcoming available slots
   * for a single verified doctor.
   */
  async getPublicDoctorById(doctorProfileId: number) {
    const profile = await providerProfileRepository.findWithUserById(doctorProfileId);
    if (!profile || profile.verificationStatus !== 'verified' || !profile.isActive) {
      throw new NotFoundError('Doctor profile not found.', 'DOCTOR_NOT_FOUND');
    }

    const [specialtiesMap, activeServices, upcomingSlots] = await Promise.all([
      providerProfileRepository.getSpecialtiesMapForProviders([profile.id]),
      serviceRepository.findByProviderId(profile.id, true),
      slotRepository.listPublicUpcomingSlots(profile.id),
    ]);

    return {
      id: profile.id,
      userId: profile.userId,
      fullName: profile.fullName,
      phone: profile.phone,
      licenseNumber: profile.licenseNumber,
      qualifications: profile.qualifications,
      yearsOfExperience: profile.yearsOfExperience,
      bio: profile.bio,
      clinicName: profile.clinicName,
      clinicAddress: profile.clinicAddress,
      city: profile.city,
      verificationStatus: profile.verificationStatus,
      specialties: specialtiesMap.get(profile.id) ?? [],
      services: activeServices,
      upcomingSlots,
    };
  },

  /**
   * Returns public upcoming `available` slots for a verified doctor (with optional date bounds).
   */
  async getPublicDoctorSlots(doctorProfileId: number, from?: Date, to?: Date) {
    const profile = await providerProfileRepository.findWithUserById(doctorProfileId);
    if (!profile || profile.verificationStatus !== 'verified' || !profile.isActive) {
      throw new NotFoundError('Doctor profile not found.', 'DOCTOR_NOT_FOUND');
    }
    return slotRepository.listPublicUpcomingSlots(profile.id, from, to);
  },

  /**
   * Fetches the authenticated doctor's own profile (regardless of verification status).
   */
  async getOwnProfile(userId: number) {
    const profile = await providerProfileRepository.findByUserId(userId);
    if (!profile) {
      return null;
    }
    const specialtiesMap = await providerProfileRepository.getSpecialtiesMapForProviders([
      profile.id,
    ]);
    return {
      ...profile,
      specialties: specialtiesMap.get(profile.id) ?? [],
    };
  },

  /**
   * Creates or updates the authenticated doctor's profile and M:N specialty assignments atomically.
   * New profiles start in `pending` verification status until approved by an Admin (ADR-008).
   */
  async upsertOwnProfile(userId: number, input: UpsertDoctorProfileInput) {
    const foundSpecialties = await specialtyRepository.findByIds(input.specialtyIds);
    if (foundSpecialties.length !== input.specialtyIds.length) {
      throw new ValidationError('One or more selected specialties do not exist.', [
        { field: 'specialtyIds', message: 'Invalid specialty ID provided' },
      ]);
    }

    const existingOwnProfile = await providerProfileRepository.findByUserId(userId);
    const licenseOwner = await providerProfileRepository.findByLicenseNumber(input.licenseNumber);
    if (licenseOwner && licenseOwner.userId !== userId) {
      throw new ConflictError(
        'This medical license number is already registered to another doctor.',
        'LICENSE_ALREADY_EXISTS',
      );
    }

    const savedProfile = await db.transaction(async (tx) => {
      const profile = existingOwnProfile
        ? await providerProfileRepository.updateById(
            existingOwnProfile.id,
            {
              licenseNumber: input.licenseNumber,
              qualifications: input.qualifications,
              yearsOfExperience: input.yearsOfExperience,
              bio: input.bio ?? null,
              clinicName: input.clinicName ?? null,
              clinicAddress: input.clinicAddress ?? null,
              city: input.city ?? null,
            },
            tx,
          )
        : await providerProfileRepository.create(
            {
              userId,
              licenseNumber: input.licenseNumber,
              qualifications: input.qualifications,
              yearsOfExperience: input.yearsOfExperience,
              bio: input.bio ?? null,
              clinicName: input.clinicName ?? null,
              clinicAddress: input.clinicAddress ?? null,
              city: input.city ?? null,
              verificationStatus: 'pending',
            },
            tx,
          );

      if (!profile) {
        throw new Error('Failed to persist doctor profile.');
      }

      await providerProfileRepository.replaceSpecialties(profile.id, input.specialtyIds, tx);
      return profile;
    });

    const specialtiesMap = await providerProfileRepository.getSpecialtiesMapForProviders([
      savedProfile.id,
    ]);
    return {
      ...savedProfile,
      specialties: specialtiesMap.get(savedProfile.id) ?? [],
    };
  },

  /**
   * Resolves a doctor's own `provider_profiles` record or throws 422 if onboarding is incomplete.
   */
  async requireDoctorProfileByUserId(userId: number) {
    const profile = await providerProfileRepository.findByUserId(userId);
    if (!profile) {
      throw new BusinessRuleError(
        'Please complete your doctor profile before managing services, slots, or dashboard metrics.',
        'DOCTOR_PROFILE_REQUIRED',
      );
    }
    return profile;
  },

  /**
   * Returns aggregated booking, slot, and completed-revenue metrics for the doctor dashboard.
   */
  async getOwnDashboardMetrics(userId: number) {
    const profile = await this.requireDoctorProfileByUserId(userId);
    const metrics = await providerProfileRepository.getDoctorDashboardMetrics(profile.id);
    return {
      verificationStatus: profile.verificationStatus,
      ...metrics,
    };
  },
};
