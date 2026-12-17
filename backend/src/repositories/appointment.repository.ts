/**
 * Data access repository for `appointments`, supporting transactional locking,
 * cross-doctor patient overlap detection, joined history views, and Admin SQL aggregations.
 */
import { and, asc, desc, eq, gt, inArray, lt, lte, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/mysql-core';
import { type AppointmentStatus } from '../config/constants.js';
import { db, type DbExecutor } from '../db/client.js';
import {
  appointments,
  type AppointmentRecord,
  providerProfiles,
  services,
  specialties,
  users,
} from '../db/schema.js';

const patientUsers = alias(users, 'patient_users');
const doctorUsers = alias(users, 'doctor_users');

export interface AppointmentDetailDto {
  id: number;
  patientId: number;
  providerProfileId: number;
  serviceId: number;
  availabilitySlotId: number;
  consultationMode: 'in_person' | 'online';
  startTime: Date;
  endTime: Date;
  feeAmount: string;
  currency: string;
  status: AppointmentStatus;
  patientNotes: string | null;
  meetingLink: string | null;
  cancellationReason: string | null;
  cancelledBy: number | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  patient: {
    id: number;
    fullName: string;
    email: string;
    phone: string | null;
  };
  doctor: {
    profileId: number;
    userId: number;
    fullName: string;
    clinicName: string | null;
    clinicAddress: string | null;
    city: string | null;
  };
  service: {
    id: number;
    title: string;
    durationMinutes: number;
  };
}

function buildAppointmentSelect() {
  return {
    id: appointments.id,
    patientId: appointments.patientId,
    providerProfileId: appointments.providerProfileId,
    serviceId: appointments.serviceId,
    availabilitySlotId: appointments.availabilitySlotId,
    consultationMode: appointments.consultationMode,
    startTime: appointments.startTime,
    endTime: appointments.endTime,
    feeAmount: appointments.feeAmount,
    currency: appointments.currency,
    status: appointments.status,
    patientNotes: appointments.patientNotes,
    meetingLink: appointments.meetingLink,
    cancellationReason: appointments.cancellationReason,
    cancelledBy: appointments.cancelledBy,
    cancelledAt: appointments.cancelledAt,
    createdAt: appointments.createdAt,
    updatedAt: appointments.updatedAt,
    patientFullName: patientUsers.fullName,
    patientEmail: patientUsers.email,
    patientPhone: patientUsers.phone,
    doctorUserId: providerProfiles.userId,
    doctorFullName: doctorUsers.fullName,
    clinicName: providerProfiles.clinicName,
    clinicAddress: providerProfiles.clinicAddress,
    city: providerProfiles.city,
    serviceTitle: services.title,
    serviceDurationMinutes: services.durationMinutes,
  };
}

function mapDetailRow(row: {
  id: number;
  patientId: number;
  providerProfileId: number;
  serviceId: number;
  availabilitySlotId: number;
  consultationMode: 'in_person' | 'online';
  startTime: Date;
  endTime: Date;
  feeAmount: string;
  currency: string;
  status: AppointmentStatus;
  patientNotes: string | null;
  meetingLink: string | null;
  cancellationReason: string | null;
  cancelledBy: number | null;
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  patientFullName: string;
  patientEmail: string;
  patientPhone: string | null;
  doctorUserId: number;
  doctorFullName: string;
  clinicName: string | null;
  clinicAddress: string | null;
  city: string | null;
  serviceTitle: string;
  serviceDurationMinutes: number;
}): AppointmentDetailDto {
  return {
    id: row.id,
    patientId: row.patientId,
    providerProfileId: row.providerProfileId,
    serviceId: row.serviceId,
    availabilitySlotId: row.availabilitySlotId,
    consultationMode: row.consultationMode,
    startTime: row.startTime,
    endTime: row.endTime,
    feeAmount: row.feeAmount,
    currency: row.currency,
    status: row.status,
    patientNotes: row.patientNotes,
    meetingLink: row.meetingLink,
    cancellationReason: row.cancellationReason,
    cancelledBy: row.cancelledBy,
    cancelledAt: row.cancelledAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    patient: {
      id: row.patientId,
      fullName: row.patientFullName,
      email: row.patientEmail,
      phone: row.patientPhone,
    },
    doctor: {
      profileId: row.providerProfileId,
      userId: row.doctorUserId,
      fullName: row.doctorFullName,
      clinicName: row.clinicName,
      clinicAddress: row.clinicAddress,
      city: row.city,
    },
    service: {
      id: row.serviceId,
      title: row.serviceTitle,
      durationMinutes: row.serviceDurationMinutes,
    },
  };
}

export const appointmentRepository = {
  /** Finds a raw appointment record by ID. */
  async findById(id: number, executor: DbExecutor = db): Promise<AppointmentRecord | null> {
    const rows = await executor
      .select()
      .from(appointments)
      .where(eq(appointments.id, id))
      .limit(1);
    return rows[0] ?? null;
  },

  /** Acquires an InnoDB row lock on an appointment inside an open transaction. */
  async findByIdForUpdate(
    id: number,
    executor: DbExecutor,
  ): Promise<AppointmentRecord | null> {
    const rows = await executor
      .select()
      .from(appointments)
      .where(eq(appointments.id, id))
      .for('update')
      .limit(1);
    return rows[0] ?? null;
  },

  /** Loads an appointment joined with patient, doctor, and service details. */
  async findDetailById(
    id: number,
    executor: DbExecutor = db,
  ): Promise<AppointmentDetailDto | null> {
    const rows = await executor
      .select(buildAppointmentSelect())
      .from(appointments)
      .innerJoin(patientUsers, eq(appointments.patientId, patientUsers.id))
      .innerJoin(providerProfiles, eq(appointments.providerProfileId, providerProfiles.id))
      .innerJoin(doctorUsers, eq(providerProfiles.userId, doctorUsers.id))
      .innerJoin(services, eq(appointments.serviceId, services.id))
      .where(eq(appointments.id, id))
      .limit(1);

    return rows[0] ? mapDetailRow(rows[0]) : null;
  },

  /**
   * Checks whether a patient already holds an active (`pending` or `confirmed`) appointment
   * with ANY doctor overlapping `[startTime, endTime)`. Back-to-back bookings are permitted.
   */
  async findPatientOverlappingActive(
    patientId: number,
    startTime: Date,
    endTime: Date,
    executor: DbExecutor = db,
  ): Promise<AppointmentRecord | null> {
    const rows = await executor
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.patientId, patientId),
          inArray(appointments.status, ['pending', 'confirmed']),
          lt(appointments.startTime, endTime),
          gt(appointments.endTime, startTime),
        ),
      )
      .for('update')
      .limit(1);

    return rows[0] ?? null;
  },

  /** Inserts a new appointment row and returns its generated primary key. */
  async create(
    data: typeof appointments.$inferInsert,
    executor: DbExecutor = db,
  ): Promise<number> {
    const [result] = await executor.insert(appointments).values(data);
    return result.insertId;
  },

  /** Updates mutable appointment fields (status, meetingLink, cancellation info). */
  async updateById(
    id: number,
    patch: Partial<
      Pick<
        AppointmentRecord,
        'status' | 'meetingLink' | 'cancellationReason' | 'cancelledBy' | 'cancelledAt'
      >
    >,
    executor: DbExecutor = db,
  ): Promise<void> {
    await executor.update(appointments).set(patch).where(eq(appointments.id, id));
  },

  /**
   * Paginated, role-scoped appointment history & upcoming schedule listing.
   */
  async listPaginated(params: {
    patientId?: number;
    providerProfileId?: number;
    status?: AppointmentStatus;
    timeframe?: 'upcoming' | 'past';
    limit: number;
    offset: number;
  }): Promise<{ items: AppointmentDetailDto[]; total: number }> {
    const now = new Date();
    const conditions = [];

    if (params.patientId !== undefined) {
      conditions.push(eq(appointments.patientId, params.patientId));
    }
    if (params.providerProfileId !== undefined) {
      conditions.push(eq(appointments.providerProfileId, params.providerProfileId));
    }
    if (params.status) {
      conditions.push(eq(appointments.status, params.status));
    }
    if (params.timeframe === 'upcoming') {
      conditions.push(gt(appointments.startTime, now));
    } else if (params.timeframe === 'past') {
      conditions.push(lte(appointments.startTime, now));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const orderBy =
      params.timeframe === 'upcoming'
        ? [asc(appointments.startTime)]
        : [desc(appointments.startTime)];

    const [rows, countRows] = await Promise.all([
      db
        .select(buildAppointmentSelect())
        .from(appointments)
        .innerJoin(patientUsers, eq(appointments.patientId, patientUsers.id))
        .innerJoin(providerProfiles, eq(appointments.providerProfileId, providerProfiles.id))
        .innerJoin(doctorUsers, eq(providerProfiles.userId, doctorUsers.id))
        .innerJoin(services, eq(appointments.serviceId, services.id))
        .where(whereClause)
        .orderBy(...orderBy)
        .limit(params.limit)
        .offset(params.offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(appointments)
        .where(whereClause),
    ]);

    return {
      items: rows.map(mapDetailRow),
      total: Number(countRows[0]?.count ?? 0),
    };
  },

  /**
   * Platform-wide SQL aggregations (`COUNT`, `SUM`, `AVG`) powering the Admin overview dashboard.
   */
  async getAdminPlatformOverview() {
    const [userAggRows, doctorAggRows, apptAggRows, specialtyCountRows, serviceCountRows] =
      await Promise.all([
        db
          .select({
            totalUsers: sql<number>`COUNT(*)`,
            patients: sql<number>`COALESCE(SUM(CASE WHEN ${users.role} = 'patient' THEN 1 ELSE 0 END), 0)`,
            doctors: sql<number>`COALESCE(SUM(CASE WHEN ${users.role} = 'doctor' THEN 1 ELSE 0 END), 0)`,
            admins: sql<number>`COALESCE(SUM(CASE WHEN ${users.role} = 'admin' THEN 1 ELSE 0 END), 0)`,
            inactiveUsers: sql<number>`COALESCE(SUM(CASE WHEN ${users.isActive} = FALSE THEN 1 ELSE 0 END), 0)`,
          })
          .from(users),
        db
          .select({
            totalProfiles: sql<number>`COUNT(*)`,
            pendingDoctors: sql<number>`COALESCE(SUM(CASE WHEN ${providerProfiles.verificationStatus} = 'pending' THEN 1 ELSE 0 END), 0)`,
            verifiedDoctors: sql<number>`COALESCE(SUM(CASE WHEN ${providerProfiles.verificationStatus} = 'verified' THEN 1 ELSE 0 END), 0)`,
            suspendedDoctors: sql<number>`COALESCE(SUM(CASE WHEN ${providerProfiles.verificationStatus} = 'suspended' THEN 1 ELSE 0 END), 0)`,
          })
          .from(providerProfiles),
        db
          .select({
            totalAppointments: sql<number>`COUNT(*)`,
            pending: sql<number>`COALESCE(SUM(CASE WHEN ${appointments.status} = 'pending' THEN 1 ELSE 0 END), 0)`,
            confirmed: sql<number>`COALESCE(SUM(CASE WHEN ${appointments.status} = 'confirmed' THEN 1 ELSE 0 END), 0)`,
            completed: sql<number>`COALESCE(SUM(CASE WHEN ${appointments.status} = 'completed' THEN 1 ELSE 0 END), 0)`,
            cancelled: sql<number>`COALESCE(SUM(CASE WHEN ${appointments.status} = 'cancelled' THEN 1 ELSE 0 END), 0)`,
            completedVolume: sql<string>`COALESCE(SUM(CASE WHEN ${appointments.status} = 'completed' THEN ${appointments.feeAmount} ELSE 0 END), 0.00)`,
            averageBookingFee: sql<string>`COALESCE(AVG(${appointments.feeAmount}), 0.00)`,
          })
          .from(appointments),
        db.select({ count: sql<number>`COUNT(*)` }).from(specialties),
        db
          .select({ count: sql<number>`COUNT(*)` })
          .from(services)
          .where(eq(services.isActive, true)),
      ]);

    const u = userAggRows[0];
    const d = doctorAggRows[0];
    const a = apptAggRows[0];

    return {
      users: {
        total: Number(u?.totalUsers ?? 0),
        patients: Number(u?.patients ?? 0),
        doctors: Number(u?.doctors ?? 0),
        admins: Number(u?.admins ?? 0),
        inactive: Number(u?.inactiveUsers ?? 0),
      },
      doctors: {
        totalProfiles: Number(d?.totalProfiles ?? 0),
        pending: Number(d?.pendingDoctors ?? 0),
        verified: Number(d?.verifiedDoctors ?? 0),
        suspended: Number(d?.suspendedDoctors ?? 0),
      },
      appointments: {
        total: Number(a?.totalAppointments ?? 0),
        pending: Number(a?.pending ?? 0),
        confirmed: Number(a?.confirmed ?? 0),
        completed: Number(a?.completed ?? 0),
        cancelled: Number(a?.cancelled ?? 0),
        completedFeeVolume: Number(a?.completedVolume ?? 0).toFixed(2),
        averageBookingFee: Number(a?.averageBookingFee ?? 0).toFixed(2),
      },
      catalog: {
        specialtiesCount: Number(specialtyCountRows[0]?.count ?? 0),
        activeServicesCount: Number(serviceCountRows[0]?.count ?? 0),
      },
    };
  },
};
