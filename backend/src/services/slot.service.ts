/**
 * Business logic for doctor availability slots: single creation, bulk slot generation (ADR-010),
 * non-overlap validation, past-time guards, and safe updates/deletions.
 */
import { MAX_BULK_SLOTS_PER_REQUEST } from '../config/constants.js';
import { db } from '../db/client.js';
import {
  BusinessRuleError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors/AppError.js';
import { slotRepository } from '../repositories/slot.repository.js';
import {
  type BulkCreateSlotsInput,
  type CreateSlotInput,
  type ListSlotsQuery,
  type UpdateSlotInput,
} from '../validators/slot.validator.js';
import { doctorService } from './doctor.service.js';

/**
 * Splits a `[windowStart, windowEnd]` range into contiguous fixed-duration slot intervals.
 * Exported as a pure helper so slot generation logic is directly unit-testable.
 */
export function generateSlotIntervals(
  windowStart: Date,
  windowEnd: Date,
  slotDurationMinutes: number,
): Array<{ startTime: Date; endTime: Date }> {
  const durationMs = slotDurationMinutes * 60 * 1000;
  const intervals: Array<{ startTime: Date; endTime: Date }> = [];
  let cursor = windowStart.getTime();
  const endMs = windowEnd.getTime();

  while (cursor + durationMs <= endMs) {
    intervals.push({
      startTime: new Date(cursor),
      endTime: new Date(cursor + durationMs),
    });
    cursor += durationMs;
  }

  return intervals;
}

export const slotService = {
  /** Lists all slots belonging to the authenticated doctor. */
  async listOwnSlots(userId: number, query: ListSlotsQuery) {
    const profile = await doctorService.requireDoctorProfileByUserId(userId);
    return slotRepository.listForProvider(profile.id, query);
  },

  /**
   * Creates a single concrete future availability slot after checking for doctor time overlaps.
   */
  async createOwnSlot(userId: number, input: CreateSlotInput) {
    const profile = await doctorService.requireDoctorProfileByUserId(userId);
    const now = new Date();

    if (input.startTime.getTime() <= now.getTime()) {
      throw new BusinessRuleError(
        'Availability slots must start in the future.',
        'SLOT_IN_PAST',
      );
    }

    return db.transaction(async (tx) => {
      const overlaps = await slotRepository.findOverlappingSlots(
        profile.id,
        input.startTime,
        input.endTime,
        undefined,
        tx,
      );
      if (overlaps.length > 0) {
        throw new ConflictError(
          'This slot overlaps with an existing availability slot on your schedule.',
          'SLOT_OVERLAP',
        );
      }

      return slotRepository.create(
        {
          providerProfileId: profile.id,
          startTime: input.startTime,
          endTime: input.endTime,
          status: 'available',
        },
        tx,
      );
    });
  },

  /**
   * Generates and inserts multiple concrete slots across a time window (ADR-010).
   * When `skipOverlaps` is false, any overlap aborts the entire batch with `409 SLOT_OVERLAP`.
   */
  async bulkCreateOwnSlots(userId: number, input: BulkCreateSlotsInput) {
    const profile = await doctorService.requireDoctorProfileByUserId(userId);
    const now = new Date();

    if (input.windowStart.getTime() <= now.getTime()) {
      throw new BusinessRuleError(
        'Bulk slot window must start in the future.',
        'SLOT_IN_PAST',
      );
    }

    const candidates = generateSlotIntervals(
      input.windowStart,
      input.windowEnd,
      input.slotDurationMinutes,
    );

    if (candidates.length === 0) {
      throw new BusinessRuleError(
        'The requested time window is shorter than the selected slot duration.',
        'WINDOW_TOO_SHORT',
      );
    }

    if (candidates.length > MAX_BULK_SLOTS_PER_REQUEST) {
      throw new BusinessRuleError(
        `You can generate at most ${MAX_BULK_SLOTS_PER_REQUEST} slots in a single request.`,
        'BULK_SLOT_LIMIT_EXCEEDED',
      );
    }

    return db.transaction(async (tx) => {
      const existingOverlaps = await slotRepository.findOverlappingSlots(
        profile.id,
        input.windowStart,
        input.windowEnd,
        undefined,
        tx,
      );

      const nonOverlapping = candidates.filter((candidate) => {
        return !existingOverlaps.some(
          (existing) =>
            existing.startTime.getTime() < candidate.endTime.getTime() &&
            existing.endTime.getTime() > candidate.startTime.getTime(),
        );
      });

      const skippedCount = candidates.length - nonOverlapping.length;
      if (skippedCount > 0 && !input.skipOverlaps) {
        throw new ConflictError(
          `${skippedCount} generated slot(s) overlap with your existing schedule. Enable skipOverlaps to insert only open intervals.`,
          'SLOT_OVERLAP',
        );
      }

      const created = await slotRepository.createMany(
        nonOverlapping.map((interval) => ({
          providerProfileId: profile.id,
          startTime: interval.startTime,
          endTime: interval.endTime,
          status: 'available' as const,
        })),
        tx,
      );

      return {
        created,
        createdCount: created.length,
        skippedCount,
      };
    });
  },

  /**
   * Updates an unbooked slot's status (`available` ↔ `blocked`) or time window.
   */
  async updateOwnSlot(userId: number, slotId: number, input: UpdateSlotInput) {
    const profile = await doctorService.requireDoctorProfileByUserId(userId);
    const existing = await slotRepository.findById(slotId);
    if (!existing) {
      throw new NotFoundError('Availability slot not found.', 'SLOT_NOT_FOUND');
    }
    if (existing.providerProfileId !== profile.id) {
      throw new ForbiddenError('You can only modify your own availability slots.');
    }
    if (existing.status === 'booked') {
      throw new ConflictError(
        'Cannot modify a slot that is currently booked. Cancel the appointment first.',
        'SLOT_BOOKED',
      );
    }

    const nextStart = input.startTime ?? existing.startTime;
    const nextEnd = input.endTime ?? existing.endTime;

    if (nextEnd.getTime() <= nextStart.getTime()) {
      throw new BusinessRuleError('End time must be strictly after start time.', 'INVALID_TIME_RANGE');
    }

    const timesChanged =
      nextStart.getTime() !== existing.startTime.getTime() ||
      nextEnd.getTime() !== existing.endTime.getTime();

    if (timesChanged && nextStart.getTime() <= Date.now()) {
      throw new BusinessRuleError(
        'Updated availability slots must start in the future.',
        'SLOT_IN_PAST',
      );
    }

    return db.transaction(async (tx) => {
      if (timesChanged) {
        const overlaps = await slotRepository.findOverlappingSlots(
          profile.id,
          nextStart,
          nextEnd,
          slotId,
          tx,
        );
        if (overlaps.length > 0) {
          throw new ConflictError(
            'The updated time window overlaps with another slot on your schedule.',
            'SLOT_OVERLAP',
          );
        }
      }

      return slotRepository.updateById(
        slotId,
        {
          ...(input.startTime !== undefined ? { startTime: input.startTime } : {}),
          ...(input.endTime !== undefined ? { endTime: input.endTime } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
        },
        tx,
      );
    });
  },

  /**
   * Deletes an unbooked slot (or blocks it if historical cancelled appointments reference it).
   */
  async deleteOwnSlot(userId: number, slotId: number) {
    const profile = await doctorService.requireDoctorProfileByUserId(userId);
    const existing = await slotRepository.findById(slotId);
    if (!existing) {
      throw new NotFoundError('Availability slot not found.', 'SLOT_NOT_FOUND');
    }
    if (existing.providerProfileId !== profile.id) {
      throw new ForbiddenError('You can only delete your own availability slots.');
    }
    if (existing.status === 'booked') {
      throw new ConflictError(
        'Cannot delete a booked availability slot. Cancel the appointment first.',
        'SLOT_BOOKED',
      );
    }

    const hasHistory = await slotRepository.hasAppointments(slotId);
    if (hasHistory) {
      await slotRepository.updateById(slotId, { status: 'blocked' });
      return {
        id: slotId,
        deleted: false,
        blocked: true,
        message: 'Slot is referenced by past appointment history and was marked as blocked instead.',
      };
    }

    await slotRepository.deleteById(slotId);
    return {
      id: slotId,
      deleted: true,
      blocked: false,
    };
  },
};
