/**
 * Business logic for listing and Admin management of medical specialties.
 */
import { ConflictError, NotFoundError } from '../errors/AppError.js';
import { specialtyRepository } from '../repositories/specialty.repository.js';
import { toSlug } from '../utils/slug.js';
import {
  type CreateSpecialtyInput,
  type UpdateSpecialtyInput,
} from '../validators/specialty.validator.js';

export const specialtyService = {
  /** Returns the full ordered specialty catalog. */
  async listSpecialties() {
    return specialtyRepository.findAll();
  },

  /** Creates a new specialty with a unique normalized slug (Admin only). */
  async createSpecialty(input: CreateSpecialtyInput) {
    const slug = toSlug(input.name);
    const existing = await specialtyRepository.findBySlug(slug);
    if (existing) {
      throw new ConflictError(
        `Specialty "${input.name}" already exists.`,
        'SPECIALTY_ALREADY_EXISTS',
      );
    }

    return specialtyRepository.create({
      name: input.name,
      slug,
      description: input.description ?? null,
    });
  },

  /** Updates a specialty name/description (Admin only). */
  async updateSpecialty(id: number, input: UpdateSpecialtyInput) {
    const existing = await specialtyRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Specialty not found.', 'SPECIALTY_NOT_FOUND');
    }

    const patch: Partial<{ name: string; slug: string; description: string | null }> = {};
    if (input.name !== undefined) {
      const nextSlug = toSlug(input.name);
      const conflict = await specialtyRepository.findBySlug(nextSlug);
      if (conflict && conflict.id !== id) {
        throw new ConflictError(
          `Specialty "${input.name}" already exists.`,
          'SPECIALTY_ALREADY_EXISTS',
        );
      }
      patch.name = input.name;
      patch.slug = nextSlug;
    }
    if (input.description !== undefined) {
      patch.description = input.description;
    }

    return specialtyRepository.updateById(id, patch);
  },

  /** Deletes an unused specialty (Admin only; MySQL FK blocks deletion if doctors use it). */
  async deleteSpecialty(id: number): Promise<void> {
    const existing = await specialtyRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Specialty not found.', 'SPECIALTY_NOT_FOUND');
    }
    await specialtyRepository.deleteById(id);
  },
};
