/**
 * Business logic for doctor-owned consultation services CRUD and public service search.
 */
import { ForbiddenError, NotFoundError, ValidationError } from '../errors/AppError.js';
import { serviceRepository } from '../repositories/service.repository.js';
import { buildPaginationMeta, getPaginationOffset } from '../utils/pagination.js';
import {
  type CreateServiceInput,
  type SearchServicesQuery,
  type UpdateServiceInput,
} from '../validators/service.validator.js';
import { doctorService } from './doctor.service.js';

export const serviceCatalogService = {
  /** Public paginated search over active services from verified doctors. */
  async searchPublicServices(query: SearchServicesQuery) {
    if (query.minFee !== undefined && query.maxFee !== undefined && query.minFee > query.maxFee) {
      throw new ValidationError('Minimum fee cannot exceed maximum fee.', [
        { field: 'minFee', message: 'minFee must be less than or equal to maxFee' },
      ]);
    }

    const offset = getPaginationOffset(query.page, query.limit);
    const { items, total } = await serviceRepository.searchPublicServices({
      q: query.q,
      specialtyId: query.specialtyId,
      doctorId: query.doctorId,
      mode: query.mode,
      minFee: query.minFee,
      maxFee: query.maxFee,
      sort: query.sort,
      limit: query.limit,
      offset,
    });

    return {
      items,
      meta: buildPaginationMeta(query.page, query.limit, total),
    };
  },

  /** Lists all consultation services owned by the authenticated doctor. */
  async listOwnServices(userId: number) {
    const profile = await doctorService.requireDoctorProfileByUserId(userId);
    return serviceRepository.findByProviderId(profile.id, false);
  },

  /** Creates a new consultation service owned by the authenticated doctor. */
  async createOwnService(userId: number, input: CreateServiceInput) {
    const profile = await doctorService.requireDoctorProfileByUserId(userId);
    return serviceRepository.create({
      providerProfileId: profile.id,
      title: input.title,
      description: input.description ?? null,
      durationMinutes: input.durationMinutes,
      feeAmount: input.feeAmount,
      currency: input.currency,
      consultationMode: input.consultationMode,
      isActive: input.isActive,
    });
  },

  /** Updates a consultation service after verifying strict doctor ownership. */
  async updateOwnService(userId: number, serviceId: number, input: UpdateServiceInput) {
    const profile = await doctorService.requireDoctorProfileByUserId(userId);
    const existing = await serviceRepository.findById(serviceId);
    if (!existing) {
      throw new NotFoundError('Consultation service not found.', 'SERVICE_NOT_FOUND');
    }
    if (existing.providerProfileId !== profile.id) {
      throw new ForbiddenError('You can only modify your own consultation services.');
    }

    return serviceRepository.updateById(serviceId, {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
      ...(input.feeAmount !== undefined ? { feeAmount: input.feeAmount } : {}),
      ...(input.currency !== undefined ? { currency: input.currency } : {}),
      ...(input.consultationMode !== undefined ? { consultationMode: input.consultationMode } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    });
  },

  /**
   * Removes a doctor's service: hard-deletes if unused, or softly deactivates (`isActive = false`)
   * when historical appointments reference it so past booking records stay intact.
   */
  async deleteOwnService(userId: number, serviceId: number) {
    const profile = await doctorService.requireDoctorProfileByUserId(userId);
    const existing = await serviceRepository.findById(serviceId);
    if (!existing) {
      throw new NotFoundError('Consultation service not found.', 'SERVICE_NOT_FOUND');
    }
    if (existing.providerProfileId !== profile.id) {
      throw new ForbiddenError('You can only delete your own consultation services.');
    }

    const inUse = await serviceRepository.hasAppointments(serviceId);
    if (inUse) {
      await serviceRepository.updateById(serviceId, { isActive: false });
      return {
        id: serviceId,
        deleted: false,
        deactivated: true,
        message: 'Service has existing appointment history and was deactivated instead of deleted.',
      };
    }

    await serviceRepository.deleteById(serviceId);
    return {
      id: serviceId,
      deleted: true,
      deactivated: false,
    };
  },
};
