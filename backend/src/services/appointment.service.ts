/**
 * Core appointment booking, status lifecycle, cancellation, and conflict-prevention service (ADR-011, ADR-013).
 * Runs booking and cancellation inside MySQL transactions with `SELECT ... FOR UPDATE` row locks.
 */
import {
  type AppointmentStatus,
  PATIENT_CANCELLATION_CUTOFF_HOURS,
  PATIENT_CANCELLATION_CUTOFF_MS,
  type UserRole,
} from '../config/constants.js';
import { db } from '../db/client.js';
import {
  BusinessRuleError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../errors/AppError.js';
import { appointmentRepository } from '../repositories/appointment.repository.js';
import { providerProfileRepository } from '../repositories/providerProfile.repository.js';
import { serviceRepository } from '../repositories/service.repository.js';
import { slotRepository } from '../repositories/slot.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { buildPaginationMeta, getPaginationOffset } from '../utils/pagination.js';
import {
  type CancelAppointmentInput,
  type CreateAppointmentInput,
  type ListAppointmentsQuery,
  type UpdateAppointmentStatusInput,
} from '../validators/appointment.validator.js';
import { doctorService } from './doctor.service.js';

/**
 * Pure finite-state validator for doctor-driven appointment status transitions (ADR-011).
 * Only `pending → confirmed` and `confirmed → completed` are permitted via `/status`.
 */
export function assertValidDoctorStatusTransition(
  currentStatus: AppointmentStatus,
  nextStatus: 'confirmed' | 'completed',
): void {
  const isValid =
    (currentStatus === 'pending' && nextStatus === 'confirmed') ||
    (currentStatus === 'confirmed' && nextStatus === 'completed');

  if (!isValid) {
    throw new BusinessRuleError(
      `Cannot transition appointment from "${currentStatus}" to "${nextStatus}".`,
      'INVALID_STATUS_TRANSITION',
    );
  }
}

/**
 * Pure cutoff check verifying a patient is cancelling at least 2 hours before `startTime` (ADR-011).
 */
export function assertPatientWithinCancellationWindow(
  appointmentStartTime: Date,
  now: Date = new Date(),
): void {
  const remainingMs = appointmentStartTime.getTime() - now.getTime();
  if (remainingMs < PATIENT_CANCELLATION_CUTOFF_MS) {
    throw new BusinessRuleError(
      `Patients can only cancel appointments at least ${PATIENT_CANCELLATION_CUTOFF_HOURS} hours before the scheduled start time.`,
      'CANCELLATION_WINDOW_PASSED',
    );
  }
}

export const appointmentService = {
  /**
   * Books an available future consultation slot atomically inside a MySQL transaction.
   * Enforces: slot lock (`FOR UPDATE`), slot availability, future start time, verified active doctor,
   * no self-booking, valid active service + mode compatibility, and zero overlapping active patient bookings.
   */
  async bookAppointment(patientId: number, input: CreateAppointmentInput) {
    const appointmentId = await db.transaction(async (tx) => {
      const now = new Date();

      // 1. Lock the target availability slot row so concurrent requests serialize cleanly.
      const slot = await slotRepository.findByIdForUpdate(input.availabilitySlotId, tx);
      if (!slot) {
        throw new NotFoundError('Availability slot not found.', 'SLOT_NOT_FOUND');
      }
      if (slot.status !== 'available') {
        throw new ConflictError(
          'This consultation slot is no longer available.',
          'SLOT_ALREADY_BOOKED',
        );
      }
      if (slot.startTime.getTime() <= now.getTime()) {
        throw new BusinessRuleError(
          'Appointments cannot be booked in the past.',
          'SLOT_IN_PAST',
        );
      }

      // 2. Verify doctor profile is verified and active, and reject self-booking.
      const doctorProfile = await providerProfileRepository.findById(slot.providerProfileId, tx);
      if (!doctorProfile || doctorProfile.verificationStatus !== 'verified') {
        throw new BusinessRuleError(
          'This doctor is not currently verified to accept bookings.',
          'DOCTOR_NOT_VERIFIED',
        );
      }

      const doctorUser = await userRepository.findById(doctorProfile.userId, tx);
      if (!doctorUser || !doctorUser.isActive) {
        throw new BusinessRuleError(
          'This doctor account is currently unavailable for booking.',
          'DOCTOR_UNAVAILABLE',
        );
      }

      if (doctorProfile.userId === patientId) {
        throw new BusinessRuleError(
          'You cannot book an appointment with yourself.',
          'SELF_BOOKING_NOT_ALLOWED',
        );
      }

      // 3. Validate consultation service ownership, active flag, and consultation mode support.
      const service = await serviceRepository.findById(input.serviceId, tx);
      if (!service || !service.isActive) {
        throw new NotFoundError('Consultation service not found or inactive.', 'SERVICE_NOT_FOUND');
      }
      if (service.providerProfileId !== slot.providerProfileId) {
        throw new BusinessRuleError(
          'The selected consultation service does not belong to the chosen doctor.',
          'SERVICE_DOCTOR_MISMATCH',
        );
      }
      if (
        service.consultationMode !== 'both' &&
        service.consultationMode !== input.consultationMode
      ) {
        throw new BusinessRuleError(
          `This service only supports "${service.consultationMode}" consultations.`,
          'CONSULTATION_MODE_NOT_SUPPORTED',
        );
      }

      // 4. Prevent a patient from holding two overlapping active consultations across any doctor.
      const patientConflict = await appointmentRepository.findPatientOverlappingActive(
        patientId,
        slot.startTime,
        slot.endTime,
        tx,
      );
      if (patientConflict) {
        throw new ConflictError(
          'You already have another active appointment overlapping this time window.',
          'PATIENT_TIME_CONFLICT',
        );
      }

      // 5. Insert pending appointment (snapshotting time & fee) and flip slot to booked atomically.
      const createdId = await appointmentRepository.create(
        {
          patientId,
          providerProfileId: slot.providerProfileId,
          serviceId: service.id,
          availabilitySlotId: slot.id,
          consultationMode: input.consultationMode,
          startTime: slot.startTime,
          endTime: slot.endTime,
          feeAmount: service.feeAmount,
          currency: service.currency,
          status: 'pending',
          patientNotes: input.patientNotes ?? null,
        },
        tx,
      );

      await slotRepository.updateById(slot.id, { status: 'booked' }, tx);

      return createdId;
    });

    return appointmentRepository.findDetailById(appointmentId);
  },

  /**
   * Lists appointments scoped strictly to the authenticated caller's role:
   * patients see their bookings, doctors see incoming bookings, and admins see all bookings.
   */
  async listAppointmentsForActor(
    actor: { id: number; role: UserRole },
    query: ListAppointmentsQuery,
  ) {
    const offset = getPaginationOffset(query.page, query.limit);

    if (actor.role === 'patient') {
      const { items, total } = await appointmentRepository.listPaginated({
        patientId: actor.id,
        status: query.status,
        timeframe: query.timeframe,
        limit: query.limit,
        offset,
      });
      return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
    }

    if (actor.role === 'doctor') {
      const profile = await providerProfileRepository.findByUserId(actor.id);
      if (!profile) {
        return { items: [], meta: buildPaginationMeta(query.page, query.limit, 0) };
      }
      const { items, total } = await appointmentRepository.listPaginated({
        providerProfileId: profile.id,
        status: query.status,
        timeframe: query.timeframe,
        limit: query.limit,
        offset,
      });
      return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
    }

    const { items, total } = await appointmentRepository.listPaginated({
      status: query.status,
      timeframe: query.timeframe,
      limit: query.limit,
      offset,
    });
    return { items, meta: buildPaginationMeta(query.page, query.limit, total) };
  },

  /**
   * Loads a single appointment detail after verifying the caller is the patient, doctor, or an admin.
   */
  async getAppointmentByIdForActor(
    actor: { id: number; role: UserRole },
    appointmentId: number,
  ) {
    const detail = await appointmentRepository.findDetailById(appointmentId);
    if (!detail) {
      throw new NotFoundError('Appointment not found.', 'APPOINTMENT_NOT_FOUND');
    }

    const isOwnerPatient = actor.role === 'patient' && detail.patientId === actor.id;
    const isOwnerDoctor = actor.role === 'doctor' && detail.doctor.userId === actor.id;
    const isAdmin = actor.role === 'admin';

    if (!isOwnerPatient && !isOwnerDoctor && !isAdmin) {
      throw new ForbiddenError('You do not have access to this appointment.');
    }

    return detail;
  },

  /**
   * Allows the assigned doctor to confirm a pending appointment (optionally attaching a meeting link)
   * or mark a confirmed appointment as completed.
   */
  async updateAppointmentStatusAsDoctor(
    doctorUserId: number,
    appointmentId: number,
    input: UpdateAppointmentStatusInput,
  ) {
    const profile = await doctorService.requireDoctorProfileByUserId(doctorUserId);
    const existing = await appointmentRepository.findById(appointmentId);
    if (!existing) {
      throw new NotFoundError('Appointment not found.', 'APPOINTMENT_NOT_FOUND');
    }
    if (existing.providerProfileId !== profile.id) {
      throw new ForbiddenError('You can only update status for your own appointments.');
    }

    assertValidDoctorStatusTransition(existing.status, input.status);

    await appointmentRepository.updateById(appointmentId, {
      status: input.status,
      ...(input.meetingLink !== undefined ? { meetingLink: input.meetingLink } : {}),
    });

    return appointmentRepository.findDetailById(appointmentId);
  },

  /**
   * Cancels an appointment inside a MySQL transaction and releases the linked slot back to `available`
   * if the slot is still in the future (ADR-011).
   */
  async cancelAppointment(
    actor: { id: number; role: UserRole },
    appointmentId: number,
    input: CancelAppointmentInput,
  ) {
    await db.transaction(async (tx) => {
      const now = new Date();
      const appointment = await appointmentRepository.findByIdForUpdate(appointmentId, tx);
      if (!appointment) {
        throw new NotFoundError('Appointment not found.', 'APPOINTMENT_NOT_FOUND');
      }

      // Enforce ownership authorization by role.
      if (actor.role === 'patient') {
        if (appointment.patientId !== actor.id) {
          throw new ForbiddenError('You can only cancel your own appointments.');
        }
      } else if (actor.role === 'doctor') {
        const profile = await providerProfileRepository.findByUserId(actor.id, tx);
        if (!profile || appointment.providerProfileId !== profile.id) {
          throw new ForbiddenError('You can only cancel appointments assigned to you.');
        }
      }

      if (appointment.status === 'cancelled') {
        throw new ConflictError('This appointment has already been cancelled.', 'ALREADY_CANCELLED');
      }
      if (appointment.status === 'completed') {
        throw new BusinessRuleError(
          'Completed appointments cannot be cancelled.',
          'CANNOT_CANCEL_COMPLETED',
        );
      }

      // Patients must respect the 2-hour cancellation cutoff; doctors & admins may cancel anytime before completion.
      if (actor.role === 'patient') {
        assertPatientWithinCancellationWindow(appointment.startTime, now);
      }

      await appointmentRepository.updateById(
        appointment.id,
        {
          status: 'cancelled',
          cancellationReason: input.cancellationReason ?? null,
          cancelledBy: actor.id,
          cancelledAt: now,
        },
        tx,
      );

      // Atomically release the booked slot if it is still in the future so another patient can book it.
      const slot = await slotRepository.findByIdForUpdate(appointment.availabilitySlotId, tx);
      if (slot && slot.status === 'booked' && slot.startTime.getTime() > now.getTime()) {
        await slotRepository.updateById(slot.id, { status: 'available' }, tx);
      }
    });

    return appointmentRepository.findDetailById(appointmentId);
  },
};
