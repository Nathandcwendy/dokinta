/**
 * Data access repository for `provider_profiles`, `provider_specialties`, and public doctor discovery queries.
 */
import { and, asc, desc, eq, gt, gte, inArray, like, lte, or, sql } from 'drizzle-orm';
import { type ServiceConsultationMode, type VerificationStatus } from '../config/constants.js';
import { db, type DbExecutor } from '../db/client.js';
import {
  appointments,
  availabilitySlots,
  providerProfiles,
  type ProviderProfileRecord,
  providerSpecialties,
  services,
  specialties,
  users,
} from '../db/schema.js';

export interface SpecialtySummary {
  id: number;
  name: string;
  slug: string;
}

export interface DoctorCardDto {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  licenseNumber: string;
  qualifications: string;
  yearsOfExperience: number;
  bio: string | null;
  clinicName: string | null;
  clinicAddress: string | null;
  city: string | null;
  verificationStatus: VerificationStatus;
  specialties: SpecialtySummary[];
  minFee: string | null;
  maxFee: string | null;
  currency: string | null;
  upcomingSlotCount: number;
  createdAt: Date;
}

export const providerProfileRepository = {
  /** Finds a doctor profile by its own primary key. */
  async findById(id: number, executor: DbExecutor = db): Promise<ProviderProfileRecord | null> {
    const rows = await executor
      .select()
      .from(providerProfiles)
      .where(eq(providerProfiles.id, id))
      .limit(1);
    return rows[0] ?? null;
  },

  /** Finds a doctor profile by owning `users.id`. */
  async findByUserId(
    userId: number,
    executor: DbExecutor = db,
  ): Promise<ProviderProfileRecord | null> {
    const rows = await executor
      .select()
      .from(providerProfiles)
      .where(eq(providerProfiles.userId, userId))
      .limit(1);
    return rows[0] ?? null;
  },

  /** Finds a doctor profile by unique medical license number. */
  async findByLicenseNumber(
    licenseNumber: string,
    executor: DbExecutor = db,
  ): Promise<ProviderProfileRecord | null> {
    const rows = await executor
      .select()
      .from(providerProfiles)
      .where(eq(providerProfiles.licenseNumber, licenseNumber))
      .limit(1);
    return rows[0] ?? null;
  },

  /** Returns the specialties linked to one or more doctor profiles via `provider_specialties`. */
  async getSpecialtiesMapForProviders(
    providerIds: number[],
    executor: DbExecutor = db,
  ): Promise<Map<number, SpecialtySummary[]>> {
    const map = new Map<number, SpecialtySummary[]>();
    if (providerIds.length === 0) return map;

    const rows = await executor
      .select({
        providerProfileId: providerSpecialties.providerProfileId,
        id: specialties.id,
        name: specialties.name,
        slug: specialties.slug,
      })
      .from(providerSpecialties)
      .innerJoin(specialties, eq(providerSpecialties.specialtyId, specialties.id))
      .where(inArray(providerSpecialties.providerProfileId, providerIds))
      .orderBy(asc(specialties.name));

    for (const row of rows) {
      const list = map.get(row.providerProfileId) ?? [];
      list.push({ id: row.id, name: row.name, slug: row.slug });
      map.set(row.providerProfileId, list);
    }

    return map;
  },

  /** Replaces a doctor's M:N specialty links inside a transaction. */
  async replaceSpecialties(
    providerProfileId: number,
    specialtyIds: number[],
    executor: DbExecutor = db,
  ): Promise<void> {
    await executor
      .delete(providerSpecialties)
      .where(eq(providerSpecialties.providerProfileId, providerProfileId));

    if (specialtyIds.length > 0) {
      await executor.insert(providerSpecialties).values(
        specialtyIds.map((specialtyId) => ({
          providerProfileId,
          specialtyId,
        })),
      );
    }
  },

  /** Creates a doctor profile and returns the inserted row. */
  async create(
    data: typeof providerProfiles.$inferInsert,
    executor: DbExecutor = db,
  ): Promise<ProviderProfileRecord> {
    const [result] = await executor.insert(providerProfiles).values(data);
    const created = await this.findById(result.insertId, executor);
    if (!created) {
      throw new Error('Failed to load newly created doctor profile.');
    }
    return created;
  },

  /** Updates a doctor profile by ID. */
  async updateById(
    id: number,
    patch: Partial<typeof providerProfiles.$inferInsert>,
    executor: DbExecutor = db,
  ): Promise<ProviderProfileRecord | null> {
    await executor.update(providerProfiles).set(patch).where(eq(providerProfiles.id, id));
    return this.findById(id, executor);
  },

  /**
   * Public doctor search with relational joins, filtering, sorting, pagination,
   * and SQL aggregations (`MIN`/`MAX` fee and `COUNT` of upcoming available slots).
   */
  async searchVerifiedDoctors(params: {
    q?: string;
    specialtyId?: number;
    city?: string;
    mode?: ServiceConsultationMode;
    minFee?: number;
    maxFee?: number;
    availableOnly?: boolean;
    sort: 'fee_asc' | 'fee_desc' | 'experience_desc' | 'newest';
    limit: number;
    offset: number;
  }): Promise<{ items: DoctorCardDto[]; total: number }> {
    const now = new Date();
    const conditions = [
      eq(providerProfiles.verificationStatus, 'verified'),
      eq(users.isActive, true),
    ];

    if (params.city) {
      conditions.push(like(providerProfiles.city, `%${params.city}%`));
    }

    if (params.q && params.q.trim().length > 0) {
      const pattern = `%${params.q.trim()}%`;
      conditions.push(
        or(
          like(users.fullName, pattern),
          like(providerProfiles.clinicName, pattern),
          like(providerProfiles.qualifications, pattern),
          like(providerProfiles.bio, pattern),
          sql`EXISTS (
            SELECT 1 FROM services s_search
            WHERE s_search.provider_profile_id = ${providerProfiles.id}
              AND s_search.is_active = TRUE
              AND s_search.title LIKE ${pattern}
          )`,
        )!,
      );
    }

    if (params.specialtyId) {
      conditions.push(
        sql`EXISTS (
          SELECT 1 FROM provider_specialties ps_filter
          WHERE ps_filter.provider_profile_id = ${providerProfiles.id}
            AND ps_filter.specialty_id = ${params.specialtyId}
        )`,
      );
    }

    if (params.mode || params.minFee !== undefined || params.maxFee !== undefined) {
      const svcFilters = [
        sql`s_f.provider_profile_id = ${providerProfiles.id}`,
        sql`s_f.is_active = TRUE`,
      ];
      if (params.mode) {
        if (params.mode === 'both') {
          svcFilters.push(sql`s_f.consultation_mode = 'both'`);
        } else {
          // A service supporting 'both' satisfies patients looking for either in_person or online.
          svcFilters.push(sql`s_f.consultation_mode IN (${params.mode}, 'both')`);
        }
      }
      if (params.minFee !== undefined) {
        svcFilters.push(sql`s_f.fee_amount >= ${params.minFee}`);
      }
      if (params.maxFee !== undefined) {
        svcFilters.push(sql`s_f.fee_amount <= ${params.maxFee}`);
      }
      conditions.push(sql`EXISTS (SELECT 1 FROM services s_f WHERE ${sql.join(svcFilters, sql` AND `)})`);
    }

    if (params.availableOnly) {
      conditions.push(
        sql`EXISTS (
          SELECT 1 FROM availability_slots av_f
          WHERE av_f.provider_profile_id = ${providerProfiles.id}
            AND av_f.status = 'available'
            AND av_f.start_time > ${now}
        )`,
      );
    }

    const whereClause = and(...conditions);

    const minFeeExpr = sql<string | null>`(
      SELECT MIN(s_min.fee_amount) FROM services s_min
      WHERE s_min.provider_profile_id = ${providerProfiles.id} AND s_min.is_active = TRUE
    )`;
    const maxFeeExpr = sql<string | null>`(
      SELECT MAX(s_max.fee_amount) FROM services s_max
      WHERE s_max.provider_profile_id = ${providerProfiles.id} AND s_max.is_active = TRUE
    )`;
    const currencyExpr = sql<string | null>`(
      SELECT s_cur.currency FROM services s_cur
      WHERE s_cur.provider_profile_id = ${providerProfiles.id} AND s_cur.is_active = TRUE
      LIMIT 1
    )`;
    const upcomingSlotsExpr = sql<number>`(
      SELECT COUNT(*) FROM availability_slots av_cnt
      WHERE av_cnt.provider_profile_id = ${providerProfiles.id}
        AND av_cnt.status = 'available'
        AND av_cnt.start_time > ${now}
    )`;

    const orderByClause = (() => {
      switch (params.sort) {
        case 'fee_asc':
          return [sql`${minFeeExpr} IS NULL ASC`, asc(minFeeExpr), desc(providerProfiles.yearsOfExperience)];
        case 'fee_desc':
          return [sql`${minFeeExpr} IS NULL ASC`, desc(minFeeExpr), desc(providerProfiles.yearsOfExperience)];
        case 'newest':
          return [desc(providerProfiles.createdAt)];
        case 'experience_desc':
        default:
          return [desc(providerProfiles.yearsOfExperience), desc(providerProfiles.createdAt)];
      }
    })();

    const [rows, countRows] = await Promise.all([
      db
        .select({
          id: providerProfiles.id,
          userId: providerProfiles.userId,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
          licenseNumber: providerProfiles.licenseNumber,
          qualifications: providerProfiles.qualifications,
          yearsOfExperience: providerProfiles.yearsOfExperience,
          bio: providerProfiles.bio,
          clinicName: providerProfiles.clinicName,
          clinicAddress: providerProfiles.clinicAddress,
          city: providerProfiles.city,
          verificationStatus: providerProfiles.verificationStatus,
          createdAt: providerProfiles.createdAt,
          minFee: minFeeExpr,
          maxFee: maxFeeExpr,
          currency: currencyExpr,
          upcomingSlotCount: upcomingSlotsExpr,
        })
        .from(providerProfiles)
        .innerJoin(users, eq(providerProfiles.userId, users.id))
        .where(whereClause)
        .orderBy(...orderByClause)
        .limit(params.limit)
        .offset(params.offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(providerProfiles)
        .innerJoin(users, eq(providerProfiles.userId, users.id))
        .where(whereClause),
    ]);

    const specialtiesMap = await this.getSpecialtiesMapForProviders(rows.map((r) => r.id));

    return {
      items: rows.map((row) => ({
        ...row,
        upcomingSlotCount: Number(row.upcomingSlotCount ?? 0),
        specialties: specialtiesMap.get(row.id) ?? [],
      })),
      total: Number(countRows[0]?.count ?? 0),
    };
  },

  /**
   * Loads a single doctor profile joined with user details (for public detail or admin review).
   */
  async findWithUserById(id: number) {
    const rows = await db
      .select({
        id: providerProfiles.id,
        userId: providerProfiles.userId,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
        isActive: users.isActive,
        licenseNumber: providerProfiles.licenseNumber,
        qualifications: providerProfiles.qualifications,
        yearsOfExperience: providerProfiles.yearsOfExperience,
        bio: providerProfiles.bio,
        clinicName: providerProfiles.clinicName,
        clinicAddress: providerProfiles.clinicAddress,
        city: providerProfiles.city,
        verificationStatus: providerProfiles.verificationStatus,
        verifiedBy: providerProfiles.verifiedBy,
        verifiedAt: providerProfiles.verifiedAt,
        createdAt: providerProfiles.createdAt,
        updatedAt: providerProfiles.updatedAt,
      })
      .from(providerProfiles)
      .innerJoin(users, eq(providerProfiles.userId, users.id))
      .where(eq(providerProfiles.id, id))
      .limit(1);

    return rows[0] ?? null;
  },

  /**
   * Lists all doctor profiles for the Admin verification queue.
   */
  async listForAdmin(params: {
    verificationStatus?: VerificationStatus;
    q?: string;
    limit: number;
    offset: number;
  }) {
    const conditions = [];
    if (params.verificationStatus) {
      conditions.push(eq(providerProfiles.verificationStatus, params.verificationStatus));
    }
    if (params.q && params.q.trim().length > 0) {
      const pattern = `%${params.q.trim()}%`;
      conditions.push(
        or(
          like(users.fullName, pattern),
          like(users.email, pattern),
          like(providerProfiles.licenseNumber, pattern),
          like(providerProfiles.clinicName, pattern),
        ),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, countRows] = await Promise.all([
      db
        .select({
          id: providerProfiles.id,
          userId: providerProfiles.userId,
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
          userIsActive: users.isActive,
          licenseNumber: providerProfiles.licenseNumber,
          qualifications: providerProfiles.qualifications,
          yearsOfExperience: providerProfiles.yearsOfExperience,
          clinicName: providerProfiles.clinicName,
          city: providerProfiles.city,
          verificationStatus: providerProfiles.verificationStatus,
          verifiedAt: providerProfiles.verifiedAt,
          createdAt: providerProfiles.createdAt,
        })
        .from(providerProfiles)
        .innerJoin(users, eq(providerProfiles.userId, users.id))
        .where(whereClause)
        .orderBy(desc(providerProfiles.createdAt))
        .limit(params.limit)
        .offset(params.offset),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(providerProfiles)
        .innerJoin(users, eq(providerProfiles.userId, users.id))
        .where(whereClause),
    ]);

    const specialtiesMap = await this.getSpecialtiesMapForProviders(rows.map((r) => r.id));

    return {
      items: rows.map((row) => ({
        ...row,
        specialties: specialtiesMap.get(row.id) ?? [],
      })),
      total: Number(countRows[0]?.count ?? 0),
    };
  },

  /**
   * Computes aggregated booking and revenue KPIs for a doctor's own dashboard using SQL aggregations.
   */
  async getDoctorDashboardMetrics(providerProfileId: number) {
    const now = new Date();

    const [apptAggRows, slotCountRows, serviceCountRows] = await Promise.all([
      db
        .select({
          totalAppointments: sql<number>`COUNT(*)`,
          pendingCount: sql<number>`COALESCE(SUM(CASE WHEN ${appointments.status} = 'pending' THEN 1 ELSE 0 END), 0)`,
          confirmedCount: sql<number>`COALESCE(SUM(CASE WHEN ${appointments.status} = 'confirmed' THEN 1 ELSE 0 END), 0)`,
          completedCount: sql<number>`COALESCE(SUM(CASE WHEN ${appointments.status} = 'completed' THEN 1 ELSE 0 END), 0)`,
          cancelledCount: sql<number>`COALESCE(SUM(CASE WHEN ${appointments.status} = 'cancelled' THEN 1 ELSE 0 END), 0)`,
          upcomingCount: sql<number>`COALESCE(SUM(CASE WHEN ${appointments.status} IN ('pending', 'confirmed') AND ${appointments.startTime} > ${now} THEN 1 ELSE 0 END), 0)`,
          completedRevenue: sql<string>`COALESCE(SUM(CASE WHEN ${appointments.status} = 'completed' THEN ${appointments.feeAmount} ELSE 0 END), 0.00)`,
          averageFee: sql<string>`COALESCE(AVG(${appointments.feeAmount}), 0.00)`,
        })
        .from(appointments)
        .where(eq(appointments.providerProfileId, providerProfileId)),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(availabilitySlots)
        .where(
          and(
            eq(availabilitySlots.providerProfileId, providerProfileId),
            eq(availabilitySlots.status, 'available'),
            gt(availabilitySlots.startTime, now),
          ),
        ),
      db
        .select({ count: sql<number>`COUNT(*)` })
        .from(services)
        .where(and(eq(services.providerProfileId, providerProfileId), eq(services.isActive, true))),
    ]);

    const agg = apptAggRows[0];
    return {
      totalAppointments: Number(agg?.totalAppointments ?? 0),
      upcomingAppointments: Number(agg?.upcomingCount ?? 0),
      pendingRequests: Number(agg?.pendingCount ?? 0),
      confirmedAppointments: Number(agg?.confirmedCount ?? 0),
      completedAppointments: Number(agg?.completedCount ?? 0),
      cancelledAppointments: Number(agg?.cancelledCount ?? 0),
      completedRevenue: Number(agg?.completedRevenue ?? 0).toFixed(2),
      averageConsultationFee: Number(agg?.averageFee ?? 0).toFixed(2),
      openUpcomingSlots: Number(slotCountRows[0]?.count ?? 0),
      activeServicesCount: Number(serviceCountRows[0]?.count ?? 0),
    };
  },
};

// Re-export helpers used elsewhere when composing range conditions.
export { gte, lte };
