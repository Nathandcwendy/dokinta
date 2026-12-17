/**
 * Automated tests verifying Dokinta's highest-risk domain logic (ADR-010, ADR-011, ADR-013):
 * - Double-booking prevention (`SLOT_ALREADY_BOOKED`)
 * - Past-slot and unverified-doctor booking guards
 * - Cross-doctor patient time-overlap prevention (`PATIENT_TIME_CONFLICT`)
 * - Atomic appointment cancellation, 2-hour patient cutoff, and slot release
 * - Doctor status finite-state transitions
 * - Bulk availability slot generation and overlap validation
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/db/client.js', () => ({
  db: {
    transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => callback({})),
  },
  pool: { end: vi.fn() },
  checkDatabaseConnection: vi.fn(async () => true),
  closeDatabasePool: vi.fn(async () => undefined),
}));

vi.mock('../src/repositories/slot.repository.js', () => ({
  slotRepository: {
    findById: vi.fn(),
    findByIdForUpdate: vi.fn(),
    findOverlappingSlots: vi.fn(),
    listPublicUpcomingSlots: vi.fn(),
    listForProvider: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    updateById: vi.fn(),
    hasAppointments: vi.fn(),
    deleteById: vi.fn(),
  },
}));

vi.mock('../src/repositories/providerProfile.repository.js', () => ({
  providerProfileRepository: {
    findById: vi.fn(),
    findByUserId: vi.fn(),
    findByLicenseNumber: vi.fn(),
    getSpecialtiesMapForProviders: vi.fn(),
    replaceSpecialties: vi.fn(),
    create: vi.fn(),
    updateById: vi.fn(),
    searchVerifiedDoctors: vi.fn(),
    findWithUserById: vi.fn(),
    listForAdmin: vi.fn(),
    getDoctorDashboardMetrics: vi.fn(),
  },
}));

import type * as UserRepoModule from '../src/repositories/user.repository.js';

vi.mock('../src/repositories/user.repository.js', async (importOriginal) => {
  const actual = await importOriginal<typeof UserRepoModule>();
  return {
    ...actual,
    userRepository: {
      findById: vi.fn(),
      findByEmail: vi.fn(),
      create: vi.fn(),
      updateById: vi.fn(),
      listPaginated: vi.fn(),
    },
  };
});

vi.mock('../src/repositories/service.repository.js', () => ({
  serviceRepository: {
    findById: vi.fn(),
    findByProviderId: vi.fn(),
    create: vi.fn(),
    updateById: vi.fn(),
    hasAppointments: vi.fn(),
    deleteById: vi.fn(),
    searchPublicServices: vi.fn(),
  },
}));

vi.mock('../src/repositories/appointment.repository.js', () => ({
  appointmentRepository: {
    findById: vi.fn(),
    findByIdForUpdate: vi.fn(),
    findDetailById: vi.fn(),
    findPatientOverlappingActive: vi.fn(),
    create: vi.fn(),
    updateById: vi.fn(),
    listPaginated: vi.fn(),
    getAdminPlatformOverview: vi.fn(),
  },
}));

import { BusinessRuleError, ConflictError } from '../src/errors/AppError.js';
import { appointmentRepository } from '../src/repositories/appointment.repository.js';
import { providerProfileRepository } from '../src/repositories/providerProfile.repository.js';
import { serviceRepository } from '../src/repositories/service.repository.js';
import { slotRepository } from '../src/repositories/slot.repository.js';
import { userRepository } from '../src/repositories/user.repository.js';
import {
  appointmentService,
  assertPatientWithinCancellationWindow,
  assertValidDoctorStatusTransition,
} from '../src/services/appointment.service.js';
import { generateSlotIntervals, slotService } from '../src/services/slot.service.js';

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

describe('Appointment Booking, Conflict Prevention & Cancellation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const verifiedDoctorProfile = {
    id: 20731,
    userId: 10490,
    licenseNumber: 'MDCN-NG-48219',
    qualifications: 'MBBS, FWACP',
    yearsOfExperience: 10,
    bio: null,
    clinicName: 'City Heart Clinic',
    clinicAddress: '10 Marina Road',
    city: 'Lagos',
    verificationStatus: 'verified' as const,
    verifiedBy: 10481,
    verifiedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const activeDoctorUser = {
    id: 10490,
    fullName: 'Dr. Amara Okafor',
    email: 'amara@dokinta.health',
    passwordHash: 'hash',
    phone: null,
    role: 'doctor' as const,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const activeService = {
    id: 30641,
    providerProfileId: 20731,
    title: 'Cardiology Consult',
    description: 'Initial consult',
    durationMinutes: 30,
    feeAmount: '25000.00',
    currency: 'NGN',
    consultationMode: 'both' as const,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('prevents double-booking when the locked slot is already booked (409 SLOT_ALREADY_BOOKED)', async () => {
    vi.mocked(slotRepository.findByIdForUpdate).mockResolvedValue({
      id: 40911,
      providerProfileId: 20731,
      startTime: hoursFromNow(24),
      endTime: hoursFromNow(24.5),
      status: 'booked',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      appointmentService.bookAppointment(10500, {
        serviceId: 30641,
        availabilitySlotId: 40911,
        consultationMode: 'online',
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'SLOT_ALREADY_BOOKED',
    });

    expect(appointmentRepository.create).not.toHaveBeenCalled();
  });

  it('rejects booking a slot in the past (422 SLOT_IN_PAST)', async () => {
    vi.mocked(slotRepository.findByIdForUpdate).mockResolvedValue({
      id: 40912,
      providerProfileId: 20731,
      startTime: hoursFromNow(-2),
      endTime: hoursFromNow(-1.5),
      status: 'available',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      appointmentService.bookAppointment(10500, {
        serviceId: 30641,
        availabilitySlotId: 40912,
        consultationMode: 'in_person',
      }),
    ).rejects.toMatchObject({
      statusCode: 422,
      code: 'SLOT_IN_PAST',
    });
  });

  it('rejects booking an unverified doctor (422 DOCTOR_NOT_VERIFIED)', async () => {
    vi.mocked(slotRepository.findByIdForUpdate).mockResolvedValue({
      id: 40913,
      providerProfileId: 20731,
      startTime: hoursFromNow(24),
      endTime: hoursFromNow(24.5),
      status: 'available',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(providerProfileRepository.findById).mockResolvedValue({
      ...verifiedDoctorProfile,
      verificationStatus: 'pending',
    });

    await expect(
      appointmentService.bookAppointment(10500, {
        serviceId: 30641,
        availabilitySlotId: 40913,
        consultationMode: 'online',
      }),
    ).rejects.toMatchObject({
      statusCode: 422,
      code: 'DOCTOR_NOT_VERIFIED',
    });
  });

  it('prevents a patient from booking two overlapping active appointments across doctors (409 PATIENT_TIME_CONFLICT)', async () => {
    const start = hoursFromNow(24);
    const end = hoursFromNow(24.5);

    vi.mocked(slotRepository.findByIdForUpdate).mockResolvedValue({
      id: 40914,
      providerProfileId: 20731,
      startTime: start,
      endTime: end,
      status: 'available',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(providerProfileRepository.findById).mockResolvedValue(verifiedDoctorProfile);
    vi.mocked(userRepository.findById).mockResolvedValue(activeDoctorUser);
    vi.mocked(serviceRepository.findById).mockResolvedValue(activeService);
    vi.mocked(appointmentRepository.findPatientOverlappingActive).mockResolvedValue({
      id: 51291,
      patientId: 10500,
      providerProfileId: 20999,
      serviceId: 30999,
      availabilitySlotId: 40999,
      activeSlotId: 40999,
      consultationMode: 'in_person',
      startTime: start,
      endTime: end,
      feeAmount: '15000.00',
      currency: 'NGN',
      status: 'confirmed',
      patientNotes: null,
      meetingLink: null,
      cancellationReason: null,
      cancelledBy: null,
      cancelledAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await expect(
      appointmentService.bookAppointment(10500, {
        serviceId: 30641,
        availabilitySlotId: 40914,
        consultationMode: 'online',
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'PATIENT_TIME_CONFLICT',
    });

    expect(slotRepository.updateById).not.toHaveBeenCalled();
  });

  it('books an open future slot atomically and flips slot status to booked', async () => {
    const start = hoursFromNow(48);
    const end = hoursFromNow(48.5);

    vi.mocked(slotRepository.findByIdForUpdate).mockResolvedValue({
      id: 40915,
      providerProfileId: 20731,
      startTime: start,
      endTime: end,
      status: 'available',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(providerProfileRepository.findById).mockResolvedValue(verifiedDoctorProfile);
    vi.mocked(userRepository.findById).mockResolvedValue(activeDoctorUser);
    vi.mocked(serviceRepository.findById).mockResolvedValue(activeService);
    vi.mocked(appointmentRepository.findPatientOverlappingActive).mockResolvedValue(null);
    vi.mocked(appointmentRepository.create).mockResolvedValue(51295);
    vi.mocked(appointmentRepository.findDetailById).mockResolvedValue({
      id: 51295,
      patientId: 10500,
      providerProfileId: 20731,
      serviceId: 30641,
      availabilitySlotId: 40915,
      consultationMode: 'online',
      startTime: start,
      endTime: end,
      feeAmount: '25000.00',
      currency: 'NGN',
      status: 'pending',
      patientNotes: 'Mild chest tightness',
      meetingLink: null,
      cancellationReason: null,
      cancelledBy: null,
      cancelledAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      patient: { id: 10500, fullName: 'Patient One', email: 'p1@dokinta.health', phone: null },
      doctor: {
        profileId: 20731,
        userId: 10490,
        fullName: 'Dr. Amara Okafor',
        clinicName: 'City Heart Clinic',
        clinicAddress: '10 Marina Road',
        city: 'Lagos',
      },
      service: { id: 30641, title: 'Cardiology Consult', durationMinutes: 30 },
    });

    const booked = await appointmentService.bookAppointment(10500, {
      serviceId: 30641,
      availabilitySlotId: 40915,
      consultationMode: 'online',
      patientNotes: 'Mild chest tightness',
    });

    expect(booked?.id).toBe(51295);
    expect(booked?.status).toBe('pending');
    expect(slotRepository.updateById).toHaveBeenCalledWith(40915, { status: 'booked' }, {});
  });

  it('enforces the 2-hour patient cancellation cutoff and releases future slots when cancelled in time', async () => {
    const now = new Date();
    expect(() =>
      assertPatientWithinCancellationWindow(new Date(now.getTime() + 90 * 60 * 1000), now),
    ).toThrow(BusinessRuleError);

    expect(() =>
      assertPatientWithinCancellationWindow(new Date(now.getTime() + 3 * 60 * 60 * 1000), now),
    ).not.toThrow();

    const futureStart = hoursFromNow(5);
    const futureEnd = hoursFromNow(5.5);

    vi.mocked(appointmentRepository.findByIdForUpdate).mockResolvedValue({
      id: 51295,
      patientId: 10500,
      providerProfileId: 20731,
      serviceId: 30641,
      availabilitySlotId: 40915,
      activeSlotId: 40915,
      consultationMode: 'online',
      startTime: futureStart,
      endTime: futureEnd,
      feeAmount: '25000.00',
      currency: 'NGN',
      status: 'confirmed',
      patientNotes: null,
      meetingLink: null,
      cancellationReason: null,
      cancelledBy: null,
      cancelledAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(slotRepository.findByIdForUpdate).mockResolvedValue({
      id: 40915,
      providerProfileId: 20731,
      startTime: futureStart,
      endTime: futureEnd,
      status: 'booked',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(appointmentRepository.findDetailById).mockResolvedValue(null);

    await appointmentService.cancelAppointment(
      { id: 10500, role: 'patient' },
      51295,
      { cancellationReason: 'Schedule changed' },
    );

    expect(appointmentRepository.updateById).toHaveBeenCalledWith(
      51295,
      expect.objectContaining({
        status: 'cancelled',
        cancellationReason: 'Schedule changed',
        cancelledBy: 10500,
      }),
      {},
    );
    expect(slotRepository.updateById).toHaveBeenCalledWith(40915, { status: 'available' }, {});
  });

  it('validates doctor appointment status state machine transitions strictly', () => {
    expect(() => assertValidDoctorStatusTransition('pending', 'confirmed')).not.toThrow();
    expect(() => assertValidDoctorStatusTransition('confirmed', 'completed')).not.toThrow();

    expect(() => assertValidDoctorStatusTransition('pending', 'completed')).toThrow(
      BusinessRuleError,
    );
    expect(() => assertValidDoctorStatusTransition('cancelled', 'confirmed')).toThrow(
      BusinessRuleError,
    );
    expect(() => assertValidDoctorStatusTransition('completed', 'confirmed')).toThrow(
      BusinessRuleError,
    );
  });

  it('generates contiguous fixed-duration bulk slots and rejects overlaps when skipOverlaps is false', async () => {
    const start = hoursFromNow(24);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    const intervals = generateSlotIntervals(start, end, 30);

    expect(intervals).toHaveLength(4);
    expect(intervals[0]?.endTime.getTime()).toBe(intervals[1]?.startTime.getTime());

    vi.mocked(providerProfileRepository.findByUserId).mockResolvedValue(verifiedDoctorProfile);
    vi.mocked(slotRepository.findOverlappingSlots).mockResolvedValue([
      {
        id: 40990,
        providerProfileId: 20731,
        startTime: intervals[1]!.startTime,
        endTime: intervals[1]!.endTime,
        status: 'available',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    await expect(
      slotService.bulkCreateOwnSlots(10490, {
        windowStart: start,
        windowEnd: end,
        slotDurationMinutes: 30,
        skipOverlaps: false,
      }),
    ).rejects.toThrow(ConflictError);
  });
});
