/**
 * Data access repository for consultation `services` CRUD and public discovery queries.
 */
import { and, asc, desc, eq, gte, inArray, like, lte, or, sql } from 'drizzle-orm';
import { type ServiceConsultationMode } from '../config/constants.js';
import { db, type DbExecutor } from '../db/client.js';
import {
  appointments,
  providerProfiles,
  services,
  type ServiceRecord,
  users,
} from '../db/schema.js';

export const serviceRepository = {
  /** Finds a service by primary key. */
  async findById(id: number, executor: DbExecutor = db): Promise<ServiceRecord | null> {
    const rows = await executor.select().from(services).where(eq(services.id, id)).limit(1);
    return rows[0] ?? null;
  },

  /** Lists all services belonging to a doctor (active and inactive). */
  async findByProviderId(
    providerProfileId: number,
    onlyActive = false,
    executor: DbExecutor = db,
  ): Promise<ServiceRecord[]> {
    const conditions = [eq(services.providerProfileId, providerProfileId)];
    if (onlyActive) {
      conditions.push(eq(services.isActive, true));
    }
    return executor
      .select()
      .from(services)
      .where(and(...conditions))
      .orderBy(asc(services.feeAmount), desc(services.createdAt));
  },

  /** Creates a consultation service. */
  async create(
    data: typeof services.$inferInsert,
    executor: DbExecutor = db,
  ): Promise<ServiceRecord> {
    const [result] = await executor.insert(services).values(data);
    const created = await this.findById(result.insertId, executor);
    if (!created) {
      throw new Error('Failed to load newly created service.');
    }
    return created;
  },

  /** Updates a consultation service by ID. */
  async updateById(
    id: number,
    patch: Partial<typeof services.$inferInsert>,
    executor: DbExecutor = db,
  ): Promise<ServiceRecord | null> {
    await executor.update(services).set(patch).where(eq(services.id, id));
    return this.findById(id, executor);
  },

  /** Checks whether any appointments reference this service (used to decide soft vs. hard delete). */
  async hasAppointments(serviceId: number, executor: DbExecutor = db): Promise<boolean> {
    const rows = await executor
      .select({ count: sql<number>`COUNT(*)` })
      .from(appointments)
      .where(eq(appointments.serviceId, serviceId));
    return Number(rows[0]?.count ?? 0) > 0;
  },

  /** Hard-deletes a service with no appointment history. */
  async deleteById(id: number, executor: DbExecutor = db): Promise<void> {
    await executor.delete(services).where(eq(services.id, id));
  },

  /**
   * Public search across active consultation services offered by verified doctors.
   */
  async searchPublicServices(params: {
    q?: string;
    specialtyId?: number;
    doctorId?: number;
    mode?: ServiceConsultationMode;
    minFee?: number;
    maxFee?: number;
    sort: 'fee_asc' | 'fee_desc' | 'newest';
    limit: number;
    offset: number;
  }) {
    const conditions = [
      eq(services.isActive, true),
      eq(providerProfiles.verificationStatus, 'verified'),
      eq(users.isActive, true),
    ];

    if (params.doctorId) {
      conditions.push(eq(services.providerProfileId, params.doctorId));
    }
    if (params.mode) {
      if (params.mode === 'both') {
        conditions.push(eq(services.consultationMode, 'both'));
      } else {
        conditions.push(inArray(services.consultationMode, [params.mode, 'both']));
      }
    }
    if (params.minFee !== undefined) {
      conditions.push(gte(services.feeAmount, params.minFee.toFixed(2)));
    }
    if (params.maxFee !== undefined) {
      conditions.push(lte(services.feeAmount, params.maxFee.toFixed(2)));
    }
    if (params.specialtyId) {
      conditions.push(
        sql`EXISTS (
          SELECT 1 FROM provider_specialties ps_svc
          WHERE ps_svc.provider_profile_id = ${providerProfiles.id}
            AND ps_svc.specialty_id = ${params.specialtyId}
        )`,
      );
    }
    if (params.q && params.q.trim().length > 0) {
      const pattern = `%${params.q.trim()}%`;
      conditions.push(
        or(
          like(services.title, pattern),
          like(services.description, pattern),
          like(users.fullName, pattern),
          like(providerProfiles.clinicName, pattern),
        )!,
      );
    }

    const whereClause = and(...conditions);

    const orderBy =
      params.sort === 'fee_desc'
        ? [desc(services.feeAmount), desc(services.createdAt)]
        : params.sort === 'newest'
          ? [desc(services.createdAt)]
          : [asc(services.feeAmount), desc(services.createdAt)];

    const [rows, countRows] = await Promise.all([
      db
        .select({
          id: services.id,
          providerProfileId: services.providerProfileId,
          title: services.title,
          description: services.description,
          durationMinutes: services.durationMinutes,
          feeAmount: services.feeAmount,
          currency: services.currency,
          consultationMode: services.consultationMode,
          createdAt: services.createdAt,
          doctorName: users.fullName,
          clinicName: providerProfiles.clinicName,
          city: providerProfiles.city,
        })
        .from(services)
        .innerJoin(providerProfiles, eq(services.providerProfileId, providerProfiles.id))
        .innerJoin(users, eq(providerProfiles.userId, users.id))
        .where(whereClause)
        .orderBy(...orderBy)
        .limit(params.limit)
        .offset(params.offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(services)
        .innerJoin(providerProfiles, eq(services.providerProfileId, providerProfiles.id))
        .innerJoin(users, eq(providerProfiles.userId, users.id))
        .where(whereClause),
    ]);

    return {
      items: rows,
      total: Number(countRows[0]?.count ?? 0),
    };
  },
};
